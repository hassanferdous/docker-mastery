# Challenge 4 — Backup and restore

**Rubric weight:** 25%

## Requirements

- [ ] Sample records created
- [ ] Logical backup with `pg_dump`
- [ ] New restore target created
- [ ] Backup restored
- [ ] Restored records verified
- [ ] (Optional) Filesystem-level archive of a separate test volume

## Part A — Logical backup (`pg_dump`)

```sh
# Backup (run from assignments/assignment-05)
docker compose exec -T postgres pg_dump -U app -d appdb > backups/appdb-backup.sql

# Restore target
docker compose exec postgres createdb -U app appdb_restored

# Restore
docker compose exec -T postgres psql -U app -d appdb_restored < backups/appdb-backup.sql

# Verify
docker compose exec postgres psql -U app -d appdb_restored -c "SELECT * FROM notes;"
```

### Evidence

```sh
# paste: source rows, dump file size/head, restore output, restored rows
```

## Part B — Filesystem volume archive (test volume only)

Use a separate volume, not the live Postgres one: copying data files while Postgres writes them can give an inconsistent backup.

```sh
docker volume create a05_test_data
docker run --rm -v a05_test_data:/data alpine sh -c 'echo hello > /data/file.txt'

docker run --rm -v a05_test_data:/source:ro -v "$(pwd)/backups:/backup" \
  alpine tar -czf /backup/a05_test_data.tar.gz -C /source .

docker volume create a05_test_data_restored
docker run --rm -v a05_test_data_restored:/destination -v "$(pwd)/backups:/backup:ro" \
  alpine tar -xzf /backup/a05_test_data.tar.gz -C /destination

docker run --rm -v a05_test_data_restored:/data alpine cat /data/file.txt
```

### Evidence

```sh
# paste output
```

## Explanation

<!-- Logical vs filesystem backup: when is each appropriate? Why is persistence not a backup?
     How did you prove the restore works? -->
