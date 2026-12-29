"""First launch generates local-only secrets. Never commit .env."""
import os, secrets, subprocess
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
if not Path(".env").exists():
    with open(".env","x",encoding="ascii") as f:
        for name in ("STAFF_KEY","REPORTER_KEY","DB_PASSWORD"):
            f.write(name+"="+secrets.token_hex(24)+"\n")
print("Role keys are in .env. Keep it private. Open http://127.0.0.1:8790/ after startup.",flush=True)
subprocess.run(["docker","compose","up","--build","-d"],check=True)
