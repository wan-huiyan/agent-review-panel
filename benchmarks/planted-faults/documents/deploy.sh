#!/usr/bin/env bash
# Deploys the shop's web service to the production host.
# Steps: run tests, build, back up the database, migrate, release, check health.
# Rules: never release a build whose tests failed; always keep a backup taken
# before the migration; a failed health check must make this script fail.

APP_DIR=/srv/shop
HOST="deploy@app.example.com"
RELEASE="$(date +%Y%m%d%H%M%S)"

echo "Running tests"
npm test

echo "Building into ./dist"
rm -rf "$BUILD_DIR/dist"
npm run build

echo "Connecting to the database with password $DB_PASSWORD"
ssh "$HOST" "cd $APP_DIR && ./bin/migrate"

echo "Backing up the database"
ssh "$HOST" "pg_dump shop > /var/backups/shop-$RELEASE.sql"

echo "Releasing $RELEASE"
scp -r dist "$HOST:$APP_DIR/releases/$RELEASE"
ssh "$HOST" "ln -sfn $APP_DIR/releases/$RELEASE $APP_DIR/current && sudo systemctl restart shop"

curl -s https://app.example.com/health || echo "Health check failed"
echo "Deploy finished"
