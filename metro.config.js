// Default Metro config for Expo. Kept explicit so future customization (svg
// transformer, monorepo roots) has a home.
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

module.exports = config;
