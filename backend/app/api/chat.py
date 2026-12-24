
import json
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials

from app.api.deps import bearer_scheme, get_current_user
from app.models import User
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.agent import GenieAgent


router = APIRouter(prefix="/api/chat", tags=["Genie Agent"])

agent = GenieAgent()


@router.post("", response_model=ChatResponse)
async def chat_with_genie(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
):
    result = await agent.chat(
        message=request.message,
        bearer_token=credentials.credentials,
        conversation_id=request.conversation_id,
        user_id=current_user.id,
    )

    return result


@router.post("/stream")
async def stream_chat_with_genie(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
):
    async def event_stream():
        async for event in agent.chat_stream(
            message=request.message,
            bearer_token=credentials.credentials,
            conversation_id=request.conversation_id,
            user_id=current_user.id,
        ):
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
