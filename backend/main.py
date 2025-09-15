from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uuid, json, time

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory stores
connections = {}
pair_locks = set()

class Event(BaseModel):
    type: str
    from_id: str
    to_id: str | None = None
    text: str | None = None
    is_typing: bool | None = None

@app.get("/online")
async def list_users():
    return list(connections.keys())

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(ws: WebSocket, user_id: str):
    await ws.accept()
    connections[user_id] = ws
    try:
        while True:
            data = await ws.receive_text()
            event = json.loads(data)
            etype = event.get("type")
            if etype == "message" and event.get("to_id") in connections:
                await connections[event["to_id"]].send_text(json.dumps(event))
            elif etype == "typing" and event.get("to_id") in connections:
                await connections[event["to_id"]].send_text(json.dumps(event))
            elif etype in ("invite", "invite_accept", "reaction", "leave"):
                to_user = event.get("to_id")
                if to_user in connections:
                    await connections[to_user].send_text(json.dumps(event))
    except WebSocketDisconnect:
        del connections[user_id]
