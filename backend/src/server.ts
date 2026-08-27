import { config } from './config';
import { createApp } from './app';
import { getDb, resetDatabase } from './db/connection';

/**
 * Point d'entrée du serveur : ouvre la base, initialise les données de
 * départ si nécessaire, puis lance l'écoute HTTP.
 */
const db = getDb();
resetDatabase(db);

const app = createApp(db);

app.listen(config.port, () => {
  console.log(
    `Serveur de réservation de stock démarré sur http://localhost:${config.port}`,
  );
});
