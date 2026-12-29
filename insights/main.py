from fastapi import FastAPI
from pydantic import BaseModel, Field
from redis import Redis, RedisError
from rates import estimates
import hashlib
import json

app=FastAPI()
cache=Redis(host="cache",socket_connect_timeout=1,socket_timeout=1)

class Count(BaseModel):
    category: str = Field(max_length=50)
    total: int = Field(ge=0)

@app.post("/forecast")
def forecast(items:list[Count]):
    rows=[x.model_dump() for x in items]
    key="rates:"+hashlib.sha256(json.dumps(rows,sort_keys=True).encode()).hexdigest()
    try:
        hit=cache.get(key)
        if hit:
            return json.loads(hit)
    except RedisError:
        pass
    result=estimates(rows)
    try:
        cache.setex(key,300,json.dumps(result))
    except RedisError:
        pass
    return result
