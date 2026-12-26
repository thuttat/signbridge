# Load test

Run against a local or staging server only, never production.

```sh
# from backend/
pip install -r requirements.txt -r loadtest/requirements.txt
alembic upgrade head
python -m ops.seed_loadtest_users 500
python -m ops.seed_loadtest_catalog 2000
RATE_LIMIT_ENABLED=false uvicorn app.main:app --port 8000
# second terminal
locust -f loadtest/locustfile.py --headless -H http://localhost:8000 -u 50 -r 5 -t 3m --csv results/u50
```

`RATE_LIMIT_ENABLED=false` is needed because every simulated user shares one IP, so the login limit would reject most of them. Turn it back on afterwards.

