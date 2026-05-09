#!/bin/sh
# docker-entrypoint.sh

set -e

echo "🚀 Starting Docker entrypoint..."

# Fonction pour attendre PostgreSQL
wait_for_postgres() {
    echo "⏳ Waiting for PostgreSQL to be ready..."
    
    # Extraire les infos de connexion depuis DATABASE_URL
    DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
    DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
    DB_USER=$(echo $DATABASE_URL | sed -n 's/.*\/\/\([^:]*\):.*/\1/p')
    DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\)$/\1/p')
    
    # Utiliser pg_isready pour vérifier la connexion
    until PGPASSWORD=$POSTGRES_PASSWORD pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME"; do
        echo "📡 PostgreSQL not ready yet, retrying in 2 seconds..."
        sleep 2
    done
    echo "✅ PostgreSQL is ready!"
}

# Vérifier les variables d'environnement critiques
if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL environment variable is required"
    exit 1
fi

# Attendre PostgreSQL
wait_for_postgres

# Exécuter les migrations Prisma
echo "🔄 Running Prisma migrations..."
npx prisma migrate deploy

# Vérifier que les migrations ont réussi
if [ $? -eq 0 ]; then
    echo "✅ Migrations completed successfully!"
else
    echo "❌ Migrations failed!"
    exit 1
fi

# Générer Prisma Client (vérification)
echo "🔧 Generating Prisma Client..."
npx prisma generate

echo "🎉 Starting application..."

# Exécuter la commande passée en argument
exec "$@"