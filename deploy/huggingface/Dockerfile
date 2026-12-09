FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 1000 user
WORKDIR /home/user/app

ARG REPO_URL=https://github.com/Ismailmohamedali/OcuScan.git
ARG CACHE_BUST=1
RUN git clone --depth 1 "$REPO_URL" /tmp/repo && cp -r /tmp/repo/backend/. . && rm -rf /tmp/repo

RUN pip install --no-cache-dir -r requirements.txt -r requirements-ml.txt
RUN python -c "import secrets; print(secrets.token_hex(32))" > .secret && chown -R user:user /home/user/app

USER user
ENV DATABASE_URL=sqlite:////tmp/ocuscan.db \
    MEDIA_DIR=/tmp/media \
    PYTHONUNBUFFERED=1

EXPOSE 7860
CMD ["sh", "-c", "export SECRET_KEY=${SECRET_KEY:-$(cat .secret)} && uvicorn app.main:app --host 0.0.0.0 --port 7860"]
