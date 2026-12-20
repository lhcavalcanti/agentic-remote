# Native phone login on Linux / WSL

This is optional and **off by default**. Enable it only on a trusted hub.
The operator approves one phone’s public key, not its IP address or access
to a network. No browser, node or other tunnel is enrolled.

## Prerequisites

- Use a Linux filesystem, a non-root hub account and systemd 256 or newer
  with working `systemd-creds --user` host encryption. On WSL, systemd must
  be running in the distribution. If unavailable, leave login disabled.
  User credentials protect data at rest, **not** against other processes as
  that user or root. Do not run untrusted workers under the hub account.
- Use a trusted Microsoft Linux `devtunnel` executable, not a wrapper or
  symlink. Verify its provenance independently, install it under a root-owned
  path, and record the lowercase `sha256sum` digest. The file and every
  parent directory must be root-owned and not group- or world-writable.
- The hub account must already be signed in as the private tunnel’s owner.
  Locally confirm `devtunnel user show --json` and
  `agentic-remote doctor --tunnel ID.CLUSTER`. Require exactly one HTTP,
  HTTPS or auto port matching `PORT`, and empty or deny-only tunnel **and**
  port ACLs. Never enable anonymous access. Configure the exact HTTPS origin
  in `AGENTIC_REMOTE_ALLOWED_ORIGINS` along with `http://localhost` for
  the tunnel's default rewritten Host. Keep any other required origins.
  Neither header authorizes a grant.

## Pair one phone

1. In the trusted release, as the hub account, run
   `node --import tsx server/phone-login-setup.ts` once. This pipes a fresh
   P-256 private key directly to `systemd-creds`. The two JSON fields returned
   are the encrypted credential and public point. Keep them local.
2. On the iPhone, choose **Settings → Save tunnel → Device pairing →
   Create device key**. Compare the phone’s public key in person
   or over an independently authenticated channel. Give the phone the
   matching `issuerPublicKey` and exact origin over that channel, then
   confirm the comparison and choose **Save pairing**. Both public
   points use unpadded base64url of the 65-byte uncompressed P-256 point.
   Never put a private key, grant or profile in a URL, repository or log.
3. As operator, create `/etc/agentic-remote/phone.json` outside the checkout.
   Use a root-owned directory (0750) and regular file (0640), with a private
   group readable by the hub. No symlinks or worker-writable parents. Replace
   **all** placeholders locally; username and provider must match the CLI
   exactly. Keep the public device and issuer keys distinct.

   ```json
   {
     "origin": "https://ID-PORT.CLUSTER.devtunnels.ms",
     "username": "<expected username>",
     "provider": "<expected provider>",
     "cliPath": "/usr/local/bin/devtunnel",
     "cliSha256": "<verified SHA-256>",
     "deviceKey": "<approved phone public point>",
     "issuerPublicKey": "<setup public point>",
     "issuerCredential": "<setup encrypted credential>"
   }
   ```

4. Add a drop-in to the **development** hub’s systemd user unit with
   `Environment=AGENTIC_REMOTE_PHONE_LOGIN_CONFIG=/etc/agentic-remote/phone.json`
   under `[Service]`. Reload and restart that hub when authorized. A bad
   profile or unavailable credential fails startup. Verify health, paired
   computers and sessions, then try the approved phone and an unapproved
   device. Production rollout requires separate authorization.

## What Login does

The phone starts a system browser session at `/api/phone-login/start`
on the exact private origin. Microsoft handles the browser sign-in. The
hub returns an encrypted challenge to the native app. A second system
session sends the phone's proof in an initial `X-Agentic-Phone-Proof`
header. **Continue to Agentic Remote** submits a single-use confirmation
by POST. Neither GET issues a grant. The challenge expires after two
minutes and restarting the hub drops all pending attempts.

Both directions use authenticated HPKE (P-256, HKDF-SHA256, AES-256-GCM)
bound to the configured origin, random attempt and protocol step. The
fixed `agenticremote-login` callback carries only encrypted data. The
browser cannot use it as a bearer. The decrypted grant stays in app memory
and is sent only to that tunnel's native API and event stream. **Open web**
does not perform this exchange. On an old hub, a missing header or an
expired attempt, close the browser and start a fresh Login after correcting
the setup. Do not enable request/response header or body tracing.

The hub checks account, tunnel, port, ACLs and executable before and after
requesting a `connect` grant. It never signs in, changes ACLs or requests
additional scopes. Microsoft controls the grant’s lifetime.

## Revoke / roll back

Remove the operator profile to stop new grants, remove the drop-in, then
reload and restart the hub. Clear the phone’s saved pairing. Existing grants
are not revoked by removing the profile; for immediate containment stop the
tunnel and follow Microsoft's revocation guidance. A release rollback does
not remove operator files. To re-enroll, repeat setup with fresh keys.
