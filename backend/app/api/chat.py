
from fastapi import APIRouter, Depends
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
    )

    return result
