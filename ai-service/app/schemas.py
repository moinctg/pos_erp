from pydantic import BaseModel
from typing import Optional, Any
from datetime import date, datetime


class ForecastRequest(BaseModel):
    product_id: str
    historical_days: int = 90
    forecast_days: int = 30


class ForecastResponse(BaseModel):
    product_id: str
    product_name: str
    predictions: list[dict]
    historical: list[dict]
    trend: str
    confidence: float
    suggested_purchase_quantity: float = 0
    next_month_estimate: float = 0


class InventoryForecastRequest(BaseModel):
    product_id: str


class InventoryForecastResponse(BaseModel):
    product_id: str
    product_name: str
    current_stock: float
    avg_daily_sales: float
    days_until_stockout: int
    reorder_level: float
    suggested_reorder_date: str
    suggested_reorder_quantity: float
    confidence: float
    is_critical: bool


class SupplierRecommendationRequest(BaseModel):
    product_id: Optional[str] = None
    category_id: Optional[str] = None
    limit: int = 5


class SupplierRecommendation(BaseModel):
    vendor_id: str
    vendor_name: str
    contact_person: Optional[str]
    phone: str
    price: float
    delivery_rating: float
    quality_rating: float
    price_rating: float
    overall_score: float
    recommendation: str


class SupplierRecommendationResponse(BaseModel):
    product_id: Optional[str]
    recommendations: list[SupplierRecommendation]


class AskRequest(BaseModel):
    query: str
    context: Optional[dict] = None


class AskResponse(BaseModel):
    answer: str
    confidence: float
    data: Optional[Any] = None
    follow_up_questions: list[str] = []


class SeasonalTrendRequest(BaseModel):
    product_id: str
    months: int = 12


class SeasonalTrendResponse(BaseModel):
    product_id: str
    product_name: str
    monthly_averages: list[dict]
    peak_month: str
    low_month: str
    seasonal_factor: float
    predicted_trend: str
