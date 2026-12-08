// Deletes guest suggestions from the DynamoDB table, for GDPR erasure requests
// (one id) or a clean start (all). Dry run by default: it only counts.
//
//   node api/tools/erase-suggestions.mjs --table <TableName> --id <suggestion-id>
//   node api/tools/erase-suggestions.mjs --table <TableName> --all
//   ...add --yes to actually delete.
//
// Uses your normal AWS credentials. The region defaults to eu-north-1 (or
// AWS_REGION). Output is counts and ids only, never names, emails or messages.
import { pathToFileURL } from "node:url";
import path from "node:path";

const ID_PATTERN = /^[A-Za-z0-9-]{1,128}$/;

export function parseOptions(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (!argument.startsWith("--")) throw new Error("Expected a named --option.");
    const key = argument.slice(2);
    const value = argv[index + 1];
    if (["all", "yes"].includes(key)) options[key] = true;
    else if (value && !value.startsWith("--")) { options[key] = value; index += 1; }
    else throw new Error("Missing value for --" + key + ".");
  }
  if (!options.table) throw new Error("Pass --table <TableName> (the SuggestionsTableName stack output).");
  if (Boolean(options.all) === Boolean(options.id)) throw new Error("Pass exactly one of --all or --id <suggestion-id>.");
  if (options.id && !ID_PATTERN.test(options.id)) throw new Error("Invalid suggestion id.");
  options.region ??= process.env.AWS_REGION ?? "eu-north-1";
  return options;
}

export async function eraseSuggestions(options, client, commands) {
  const { ScanCommand, DeleteCommand, BatchWriteCommand, GetCommand } = commands ?? await import("@aws-sdk/lib-dynamodb");
  if (options.id) {
    const found = await client.send(new GetCommand({ TableName: options.table, Key: { id: options.id }, ProjectionExpression: "id" }));
    if (!found.Item) return { matched: 0, deleted: 0, dryRun: !options.yes };
    if (options.yes) await client.send(new DeleteCommand({ TableName: options.table, Key: { id: options.id } }));
    return { matched: 1, deleted: options.yes ? 1 : 0, dryRun: !options.yes };
  }

  const ids = [];
  let ExclusiveStartKey;
  do {
    const page = await client.send(new ScanCommand({ TableName: options.table, ProjectionExpression: "id", ExclusiveStartKey }));
    for (const item of page.Items ?? []) ids.push(item.id);
    ExclusiveStartKey = page.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  if (!options.yes) return { matched: ids.length, deleted: 0, dryRun: true };

  let deleted = 0;
  for (let start = 0; start < ids.length; start += 25) {
    let requests = ids.slice(start, start + 25).map(id => ({ DeleteRequest: { Key: { id } } }));
    for (let attempt = 0; requests.length && attempt < 8; attempt += 1) {
      const result = await client.send(new BatchWriteCommand({ RequestItems: { [options.table]: requests } }));
      const unprocessed = result.UnprocessedItems?.[options.table] ?? [];
      deleted += requests.length - unprocessed.length;
      requests = unprocessed;
      if (requests.length) await new Promise(resolve => setTimeout(resolve, 200 * 2 ** attempt));
    }
    if (requests.length) throw new Error("DynamoDB kept throttling; run the command again to finish.");
  }
  return { matched: ids.length, deleted, dryRun: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const options = parseOptions(process.argv.slice(2));
    const { DynamoDBClient } = await import("@aws-sdk/client-dynamodb");
    const { DynamoDBDocumentClient } = await import("@aws-sdk/lib-dynamodb");
    const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: options.region }));
    const result = await eraseSuggestions(options, client);
    console.log(JSON.stringify({ table: options.table, region: options.region, ...result }, null, 2));
    if (result.dryRun) console.log("Dry run: nothing was deleted. Add --yes to delete.");
  } catch (error) {
    console.error("ERASE_FAILED", error?.name === "Error" ? error.message : (error?.name ?? "The erase command failed."));
    process.exitCode = 1;
  }
}
