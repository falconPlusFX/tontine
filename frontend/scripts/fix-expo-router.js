const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const expoRouterDir = path.join(root, 'node_modules', 'expo-router');

if (!fs.existsSync(expoRouterDir)) {
  console.log('[fix-expo-router] expo-router not installed yet; skipping.');
  process.exit(0);
}

const internalDir = path.join(expoRouterDir, 'internal');
fs.mkdirSync(internalDir, { recursive: true });

const shims = {
  testing: `try { const requireContext = require('../build/testing-library/require-context-ponyfill').default; module.exports = { requireContext }; } catch (error) { module.exports = {}; }\n`,
  routing: `try { const { getRoutes, getExactRoutes, extrapolateGroups, generateDynamic } = require('../build/getRoutes'); const { isTypedRoute, removeSupportedExtensions } = require('../build/matchers'); module.exports = { getRoutes, getExactRoutes, extrapolateGroups, generateDynamic, isTypedRoute, removeSupportedExtensions }; } catch (error) { module.exports = {}; }\n`,
  server: `try { module.exports = require('../build/server'); } catch (error) { module.exports = {}; }\n`,
  static: `try { module.exports = require('../build/static'); } catch (error) { module.exports = {}; }\n`,
  utils: `try { module.exports = require('../build/utils'); } catch (error) { module.exports = {}; }\n`,
  rsc: `try { module.exports = require('../build/rsc/exports'); } catch (error) { module.exports = {}; }\n`,
};

for (const [name, source] of Object.entries(shims)) {
  const target = path.join(internalDir, `${name}.js`);
  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, source, 'utf8');
  }
}

console.log('[fix-expo-router] expo-router internal shims ensured.');
