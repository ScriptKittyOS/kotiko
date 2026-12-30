// SPDX-FileCopyrightText: 2026 ScriptKittyOS and the Kotiko contributors
// SPDX-License-Identifier: Apache-2.0

// The patched domutils (4.1.2) for the cheerio that `web-ext lint` uses.
//
// Every domutils 3.x has known vulnerabilities, fixed only in 4.1.0 (GHSA-42h4-gpjh-8xhf,
// GHSA-67qx-9g9r-35qr and four more). cheerio 1.2.0, the latest, still asks for 3.x: it and
// its css-select read the node checks (`isTag` and others) from domutils, and version 4 no
// longer re-exports them from domhandler. This adds them back and changes nothing else.
//
// Remove this folder, and the `domutils` lines in package.json, once cheerio takes domutils 4.
export * from "domutils-v4";
export { hasChildren, isCDATA, isComment, isDocument, isTag, isText } from "domhandler";
