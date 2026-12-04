"""Pydantic v2 request and response schemas for Supply Chain E-Commerce."""

from datetime import datetime, timezone
from typing import Dict, List, Literal, Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field


UserRole = Literal["wholesaler", "retailer", "customer"]
OrderStatus = Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]


class UserRegister(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=6, max_length=128)
    name: str = Field(min_length=1, max_length=150)
    role: UserRole
    city: str = Field(min_length=1, max_length=100)


class UserLogin(BaseModel):
    email: str
    password: str


class UserPublic(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: str
    city: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    algorithm: str
    user: UserPublic


class WholesalerProduct(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    wholesaler_id: str
    wholesaler_name: str
    name: str
    description: str
    category: str
    price: float
    stock: int
    image_url: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class WholesalerProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=2000)
    category: str = Field(min_length=1, max_length=100)
    price: float = Field(gt=0)
    stock: int = Field(ge=0)
    image_url: str = Field(min_length=1, max_length=1000)


class RetailerInventory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    retailer_id: str
    retailer_name: str
    retailer_city: str
    wholesaler_product_id: str
    product_name: str
    product_description: str
    product_category: str
    product_image_url: str
    wholesale_price: float
    customer_price: float
    stock: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RetailerPurchaseRequest(BaseModel):
    wholesaler_product_id: str
    quantity: int = Field(gt=0)
    customer_price: float = Field(gt=0)


class RetailerInventoryUpdate(BaseModel):
    customer_price: float = Field(gt=0)
    stock: int = Field(ge=0)


class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_type: str  # 'retailer_purchase' or 'customer_purchase'
    buyer_id: str
    buyer_name: str
    seller_id: str
    seller_name: str
    items: List[dict]
    total_amount: float
    status: OrderStatus = "confirmed"
    payment_method: str = "direct"
    pqc_receipt_signature: Optional[str] = None
    pqc_encrypted_envelope: Optional[dict] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UpdateOrderStatus(BaseModel):
    status: OrderStatus


class CartItemInput(BaseModel):
    product_id: str
    quantity: int = Field(gt=0)


class CreateCheckoutRequest(BaseModel):
    cart_items: List[CartItemInput] = Field(min_length=1)
    origin_url: str = "http://localhost:5173"


class MockCheckoutRequest(BaseModel):
    cart_items: List[CartItemInput] = Field(min_length=1)
    payment_method: Literal["cod", "pqc_mock"] = "pqc_mock"
    shipping_note: Optional[str] = None


class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    customer_id: str
    customer_name: str
    order_items: List[dict]
    amount: float
    currency: str = "usd"
    payment_status: str = "initiated"
    fulfilled: bool = False
    order_ids: List[str] = Field(default_factory=list)
    metadata: Dict[str, str] = Field(default_factory=dict)
    pqc_encrypted_envelope: Optional[dict] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
