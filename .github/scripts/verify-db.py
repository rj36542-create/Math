"""CI helper: verifies the SQLite database created by the Windows desktop app."""
import os
import sqlite3
import sys

appdata = os.environ.get("APPDATA", "")
path = os.path.join(appdata, "com.mathmastery.papercutout", "math-mastery.sqlite3")
if not os.path.exists(path):
    print(f"FAIL: database not found at {path}")
    sys.exit(1)

conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
version = conn.execute("PRAGMA user_version").fetchone()[0]
tables = sorted(row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'"))
cards = conn.execute("SELECT COUNT(*) FROM cards").fetchone()[0]
reviews = conn.execute("SELECT COUNT(*) FROM reviews").fetchone()[0]
print(
    {
        "db": path,
        "size_bytes": os.path.getsize(path),
        "user_version": version,
        "tables": tables,
        "cards": cards,
        "reviews": reviews,
    }
)
conn.close()

missing = [t for t in ("cards", "reviews", "daily_stats", "sessions") if t not in tables]
if version != 1 or missing or cards < 1 or reviews < 1:
    print(f"FAIL: version={version} missing={missing} cards={cards} reviews={reviews}")
    sys.exit(1)
print("DB CHECK PASSED")
