// ATLAS hosted activation descriptor (ATLAS-HOST-01).
//
// The tracked source value is null: a source checkout, a standalone preview or
// any unapproved build keeps ATLAS disabled outside the local loopback opt-in.
// Only the reviewed packaging (academy/tools/build-qa.py) replaces this file in
// the private QA bundle, and verify-qa.py independently checks its exact bytes:
//   { academyOrigin: "https://...", jsRunnerOrigin: "https://..." }
// This is a product activation switch, not authentication. Access to the hosted
// Academy stays enforced by Cloudflare Access in front of the custom domain.
export const ATLAS_HOSTED = null;
