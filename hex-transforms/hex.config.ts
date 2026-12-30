import { defineHexConfig } from "@hex/commands"
import { usToAustralianEnglish } from "./us-to-au.ts"

// Hex runs this file itself and reloads it when you save. It is plain
// TypeScript or JavaScript with no npm packages: transformations return text.
export default defineHexConfig({
  // Transformations appear as optional final steps in every dictation mode.
  transformations: {
    "us-to-au-spelling": {
      name: "Australian English spelling",
      description: "Convert US English spelling to Australian English (preserves code and URLs)",
      transform: (text) => usToAustralianEnglish(text),
    },
    "trim-whitespace": {
      name: "Trim whitespace",
      description: "Remove leading and trailing whitespace",
      transform: (text) => text.trim(),
    },
  },
})
