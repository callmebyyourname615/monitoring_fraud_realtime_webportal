# Access + Grant Detail — mock

Routes: `#access`, `#access/GR-MOCK-01` through `GR-MOCK-05`.
Five grant scenarios cover Active=1, Pending review=2, Expired=1, Revoked=1, with
TEST_A=3 and TEST_B=2. Scope, expiry, subject, maker, reviewer and source remain
explicit. Historical privileged-access proposals are retained as legacy metadata
without inventing activation or original timestamps.

The Role matrix view is derived from the actual `people`, `groups` and `canSee`
functions. It does not grant fictional users new permissions. Grant scenarios never
alter the current session. Existing AN/SUP Access page visibility is unchanged.

Proposal and review dialogs are previews only. Independent review requires SUP-02
in Supervisor role, a different maker and subject, compatible reviewer assignment,
pending state and future expiry at the fixed 17 December 2026 snapshot. Expired and
revoked scenarios are not effective access. Required reasons, explicit scope/record
confirmation and expiry validation apply to previews. No grant/approval/audit state
is mutated. No SSO/MFA service is connected; P08.01 remains implementation work.

Validated: all five scenarios and counts, six identities in the actual role matrix,
maker and own-grant denial, SUP review preview with unchanged Pending review state,
proposal preview with unchanged record count, member scope and out-of-scope denial,
filter/sort/reference-focus restoration, 375px list/detail, TypeScript/build pass.
