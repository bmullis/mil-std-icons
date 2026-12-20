# Security Policy

## Supported Versions

Security fixes are applied to the latest `0.1.x` release line:

| Version   | Supported |
| --------- | --------- |
| `0.1.x`   | Yes       |
| `< 0.1.0` | No        |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, report vulnerabilities privately via GitHub Security Advisories:

- **Private disclosure form:** <https://github.com/bmullis/mil-std-icons/security/advisories/new>

Please include:

- A description of the vulnerability and its potential impact
- Minimal reproduction steps, including any input SIDC, CoT Type string, custom `ThemePalette`, or render options involved
- Affected package(s) and version(s) (`@mil-std-icons/core`, `@mil-std-icons/react`)

We aim to acknowledge reports within 3 business days and coordinate a fix and disclosure timeline with the reporter.

## SVG & XSS Security Posture

Tactical symbology renderers often process untrusted SIDC strings, CoT classifications, or operational labels in browser and map environments. MIL-STD Icons is designed with defense-in-depth against SVG/XML injection and XSS:

- **Typed SVG AST serialization:** `@mil-std-icons/core` constructs immutable SVG AST nodes and serializes all element names, attribute keys, attribute values, and text content through strict XML escaping and validation (`packages/core/src/svg/serializer.ts`), rejecting unsafe tags/attributes and control characters rather than interpolating raw HTML/SVG strings.
- **No `dangerouslySetInnerHTML`:** `@mil-std-icons/react` converts the typed SVG AST directly into React elements (`React.createElement`), enforced by automated unit tests (`packages/react/test/index.test.ts`).
- **Validated `<clipPath>` IDs:** Caller-supplied `idPrefix` values are strictly validated against an ASCII allowlist (`[a-zA-Z0-9_-]+`) before being emitted into `<clipPath>` or `clip-path="url(#...)"` references.
- **Zero runtime dependencies in `@mil-std-icons/core`:** Eliminates transitive dependency supply-chain risk for core parsing, rendering, CoT bridging, and MapLibre integration.
- **No dynamic code execution or network requests:** Neither package calls `eval`, `new Function`, or performs outbound network I/O.
