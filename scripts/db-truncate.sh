#!/bin/sh
set -eu

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

root_password="${MARIADB_ROOT_PASSWORD:-root}"
database="${MARIADB_DATABASE:-jaubi_chat}"

tables="$(
  docker-compose exec -T mariadb \
    mariadb \
    -uroot \
    -p"$root_password" \
    --batch \
    --skip-column-names \
    "$database" \
    -e "
      SELECT TABLE_NAME
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_TYPE = 'BASE TABLE'
        AND TABLE_NAME <> '_prisma_migrations'
      ORDER BY TABLE_NAME;
    "
)"

if [ -z "$tables" ]; then
  echo "삭제할 테이블이 없습니다: $database"
  exit 0
fi

{
  echo 'SET FOREIGN_KEY_CHECKS = 0;'

  for table in $tables; do
    printf 'TRUNCATE TABLE `%s`;\n' "$table"
  done

  echo 'SET FOREIGN_KEY_CHECKS = 1;'
} | docker-compose exec -T mariadb \
  mariadb \
  -uroot \
  -p"$root_password" \
  "$database"

echo "모든 애플리케이션 테이블 데이터를 삭제했습니다: $database"
