# Guest Suggestions API

This repository's encrypted family tree stays a static GitHub Pages site. This
AWS SAM stack provides a write-only guest suggestion channel and a separate,
JWT-authenticated administrator review channel. It never receives the tree
encryption password or the decrypted tree itself.

## What is deployed

- API Gateway HTTP API: public `POST /suggestions` plus authenticated `/admin/*` routes
- Submission Lambda: validates text and additive graph suggestions and stores a normalized record
- Admin Lambda: lists, reads, and status-updates suggestions after JWT authorization
- DynamoDB: on-demand table of pending suggestions
- AWS X-Ray tracing for the Lambda function
- API Gateway throttling: two requests/second with a burst of five
- API Gateway and Lambda logs retained for 14 days, without request bodies
- DynamoDB TTL: suggestions become eligible for removal after the selected
  retention period

The public endpoint remains deliberately write-only. The admin endpoints are
isolated behind a Cognito user pool and API Gateway JWT authorizer. See
`admin-review.md` for that workflow.

## Before deployment

1. Choose the exact GitHub Pages origin, without a trailing slash. For example:

   ```text
   https://example.github.io
   ```

2. Create a separate submission access code of at least 12 characters. It must
   not be the family-tree decryption password.

3. Install the [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html), authenticate the AWS CLI, and confirm the project's assigned Region in **AWS Settings → View all projects → Overview → Additional Info → Region**. Check plan/spend status in **AWS Settings → Billing**. Create Regional resources only in that selected Region.

## Deploy

Run this from the repository root:

```bash
sam build
sam deploy --guided
```

Use these parameter values during guided deployment:

- `AllowedOrigin`: the exact Pages origin from step 1
- `SubmissionAccessCode`: the separate access code from step 2
- `SuggestionRetentionDays`: `90` by default (shown to guests in the privacy notice;
  keep `suggestionRetentionDays` in `config/production.json` equal to it)

Record the `SuggestionsApiUrl` CloudFormation output.

## Connect the website

Put the public outputs in `config/production.json`. For example (replace the
illustrative URLs with the actual outputs from the project's selected Region):

```json
{
  "suggestionsApiUrl": "https://api.example.test/suggestions",
  "adminApiUrl": "https://api.example.test/admin/suggestions",
  "adminAuth": {
    "clientId": "public-cognito-app-client-id",
    "domain": "https://sign-in.example.test",
    "redirectUri": "https://example.github.io/family/",
    "logoutUri": "https://example.github.io/family/"
  },
  "privacyContactEmail": "privacy@your-domain.example",
  "suggestionRetentionDays": 90
}
```

`privacyContactEmail` is shown in the guest privacy notice as the address for
access and early-deletion requests. A production build with a suggestion
endpoint refuses to run while it is empty or a placeholder (`example.*`,
`.invalid`, `.test`). The build also adds exactly these API and sign-in origins
to the page's Content-Security-Policy `connect-src`; nothing else can be
contacted.

Run the locally verified release workflow in [the maintainer guide](../MAINTAINER.md).
The builder generates `assets/site-config.js` in `dist/`. Source defaults disable
both services. Optional ignored `config/local.json` enables local development
explicitly; it never inherits production endpoints.

The API URL and OAuth client identifier are public. The submission access code
is never put in a repository file.

When `suggestionsApiUrl` is a valid HTTPS URL, the same suggestion form is
available from both the locked screen and the unlocked tree toolbar. The locked
screen route never unlocks or renders the family tree; it only opens the
write-only suggestion form.

## Request contracts

Every request must carry `"privacyConsent": true`: the guest ticked the
required, unchecked-by-default box under the privacy notice. Without it Lambda
returns `400 Privacy consent is required` and stores nothing. The old
unversioned text format is no longer accepted.

```json
{
  "schemaVersion": 1,
  "type": "text",
  "accessCode": "shared-submission-code",
  "privacyConsent": true,
  "submitterName": "Ada Lovelace",
  "email": "ada@example.com",
  "relationship": "Great-grandchild",
  "message": "Please add the 1910 census record."
}
```

`email` and `relationship` are optional. The access code is checked by Lambda,
is not stored in DynamoDB, and is never returned in an API response.

Visual requests contain one allowlisted anchor and only proposed additions:

```json
{
  "schemaVersion": 1,
  "type": "graph",
  "anchorPersonId": "approved-anchor-id",
  "anchorCatalogVersion": "sha256:...",
  "sourceRevision": "sha256:...",
  "people": [
    {
      "id": "tmp_1",
      "firstName": "Fictional",
      "lastName": "Person",
      "birthday": "1970",
      "gender": "M"
    }
  ],
  "relationships": [
    { "from": "approved-anchor-id", "to": "tmp_1", "type": "parentOf" }
  ],
  "comment": "Optional context",
  "submitterName": "Guest",
  "email": "",
  "relationship": "Relative",
  "accessCode": "shared-submission-code",
  "privacyConsent": true
}
```

The request is limited to 64 KiB, 50 proposed people, and 100 relationships.
Only `parentOf` and `spouseOf` are supported. Unknown keys and any mutation-like
operation are rejected. `api/generated/public-anchor-allowlist.json` is bundled
with Lambda and is authoritative for both the anchor id and catalog version.

## Stored records

Both request types are stored without the access code in a common envelope:

```json
{
  "id": "server-generated-id",
  "schemaVersion": 1,
  "type": "graph",
  "status": "pending",
  "createdAt": "server timestamp",
  "updatedAt": "server timestamp",
  "expiresAt": 0,
  "submitter": {
    "name": "Guest",
    "email": "",
    "relationship": "Relative"
  },
  "payload": {
    "anchorPersonId": "approved-anchor-id",
    "anchorCatalogVersion": "sha256:...",
    "sourceRevision": "sha256:...",
    "people": [],
    "relationships": [],
    "comment": ""
  },
  "consent": {
    "notice": "suggestions-privacy-v1",
    "acceptedAt": "server timestamp"
  }
}
```

`consent` records which privacy-notice wording the guest agreed to and when
(GDPR accountability). Bump `PRIVACY_NOTICE_VERSION` in
`api/src/submit-suggestion.mjs` whenever the notice text changes. Operational logs contain request id, suggestion type, result category,
and validation category only; request bodies and personal data are not logged.

## Operations

- Monitor cost with an AWS Budget; alerts are delayed and are not a hard cap.
- DynamoDB TTL deletion is asynchronous, so expired suggestions may remain for
  some time after `expiresAt`.
- Erasure requests and clean starts: `node api/tools/erase-suggestions.mjs
  --table <SuggestionsTableName> --id <suggestion-id>` (one suggestion) or
  `--all` (everything). It is a dry run that only counts until you add `--yes`,
  and prints ids and counts only. Changing `SuggestionRetentionDays` does not
  shorten the expiry of suggestions that are already stored.
- Rotate the submission access code with a CloudFormation parameter update.
- Regenerate and commit both anchor artifacts before building Lambda whenever
  public anchor membership or labels change.
- Never remove the JWT authorizer from the admin GET/PATCH routes.
- Delete the CloudFormation stack to remove the AWS resources when the feature
  is no longer needed. Back up/export any suggestions first.
