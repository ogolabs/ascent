/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: "src",
  testRegex: ".*\\.spec\\.ts$",
  moduleFileExtensions: ["js", "json", "ts"],
  moduleNameMapper: {
    "^@openfort/openfort-node$": "<rootDir>/../test/mocks/openfort-node.mock.ts",
  },
  collectCoverageFrom: ["**/*.ts", "!**/*.spec.ts", "!scripts/**"],
};
