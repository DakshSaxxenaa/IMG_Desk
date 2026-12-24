from django.contrib.auth import authenticate, login, logout, get_user_model
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_exempt
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

User = get_user_model()


def serialize_user(user):
    full_name = getattr(user, "full_name", "") or user.email.split("@")[0]
    return {
        "id": user.id,
        "email": user.email,
        "username": user.email.split("@")[0],
        "first_name": full_name,
        "last_name": "",
        "is_staff": user.is_staff,
    }


@api_view(["POST"])
@permission_classes([AllowAny])
@csrf_exempt
def login_view(request):
    email = request.data.get("email", "").strip()
    password = request.data.get("password", "")

    authed = authenticate(request, email=email, password=password)
    if not authed:
        authed = authenticate(request, username=email, password=password)
    if not authed:
        return Response(
            {"detail": "Invalid email or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    login(request, authed)
    return Response(serialize_user(authed))


@api_view(["POST"])
@permission_classes([AllowAny])
@csrf_exempt
def signup_view(request):
    email = request.data.get("email", "").strip()
    password = request.data.get("password", "")
    name = request.data.get("name", "").strip()

    if not email or not password:
        return Response(
            {"detail": "Email and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if User.objects.filter(email=email).exists():
        return Response(
            {"detail": "An account with this email already exists."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.create_user(
        email=email,
        password=password,
        full_name=name or email.split("@")[0],
    )
    login(request, user)
    return Response(serialize_user(user), status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    logout(request)
    return Response({"detail": "Logged out."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
@ensure_csrf_cookie
def me_view(request):
    return Response(serialize_user(request.user))