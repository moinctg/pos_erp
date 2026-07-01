from fastapi import FastAPI, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from contextlib import asynccontextmanager

from app.config import settings
from app.database import get_db
from app.schemas import (
    ForecastRequest, ForecastResponse,
    InventoryForecastRequest, InventoryForecastResponse,
    SupplierRecommendationRequest, SupplierRecommendationResponse,
    AskRequest, AskResponse,
    SeasonalTrendRequest, SeasonalTrendResponse,
)
from app.services import forecast, inventory, supplier, qa

app = FastAPI(title=settings.PROJECT_NAME, version=settings.VERSION)


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "ai_enabled": settings.ENABLE_AI,
        "openai_configured": bool(settings.OPENAI_API_KEY),
    }


@app.post("/forecast/sales", response_model=ForecastResponse)
async def sales_forecast(
    request: ForecastRequest,
    db: Session = Depends(get_db),
):
    try:
        result = forecast.get_sales_forecast(
            db, request.product_id, request.historical_days, request.forecast_days
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecast failed: {str(e)}")


@app.post("/forecast/sales/top", response_model=list[ForecastResponse])
async def top_forecasts(
    limit: int = Query(5, ge=1, le=20),
    db: Session = Depends(get_db),
):
    try:
        return forecast.get_top_forecasts(db, limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get top forecasts: {str(e)}")


@app.post("/forecast/seasonal", response_model=SeasonalTrendResponse)
async def seasonal_trends(
    request: SeasonalTrendRequest,
    db: Session = Depends(get_db),
):
    try:
        return forecast.get_seasonal_trends(db, request.product_id, request.months)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Seasonal analysis failed: {str(e)}")


@app.post("/forecast/inventory", response_model=InventoryForecastResponse)
async def inventory_forecast(
    request: InventoryForecastRequest,
    db: Session = Depends(get_db),
):
    try:
        result = inventory.predict_inventory(db, request.product_id)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inventory forecast failed: {str(e)}")


@app.get("/forecast/inventory/critical", response_model=list[InventoryForecastResponse])
async def critical_inventory(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    try:
        return inventory.get_critical_inventory(db, limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get critical inventory: {str(e)}")


@app.get("/forecast/inventory/alerts")
async def inventory_alerts(db: Session = Depends(get_db)):
    try:
        return inventory.get_inventory_alerts(db)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get alerts: {str(e)}")


@app.post("/recommend/supplier", response_model=SupplierRecommendationResponse)
async def recommend_suppliers(
    request: SupplierRecommendationRequest,
    db: Session = Depends(get_db),
):
    try:
        result = supplier.recommend_suppliers(
            db, request.product_id, request.category_id, request.limit
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Supplier recommendation failed: {str(e)}")


@app.get("/recommend/supplier/best")
async def best_supplier(
    product_id: str = Query(...),
    db: Session = Depends(get_db),
):
    try:
        return supplier.get_best_vendor_by_product(db, product_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get best supplier: {str(e)}")


@app.post("/ask", response_model=AskResponse)
async def ask_question(
    request: AskRequest,
    db: Session = Depends(get_db),
):
    try:
        if settings.ENABLE_AI and settings.OPENAI_API_KEY:
            from app.services.llm_qa import ask_with_llm
            return ask_with_llm(db, request.query, request.context)
        return qa.ask_ai(db, request.query, request.context)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI query failed: {str(e)}")
