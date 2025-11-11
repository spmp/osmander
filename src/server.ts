/**
 * Server entry point
 */

import { buildApp } from './app.js';
import { loadConfig } from './config.js';

async function main() {
  const config = loadConfig();
  const app = await buildApp();

  try {
    await app.listen({
      host: config.HOST,
      port: config.PORT
    });

    console.log(`🚀 OsmAnder API running on http://${config.HOST}:${config.PORT}`);
    console.log(`📍 Health check: http://${config.HOST}:${config.PORT}/health`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

main();