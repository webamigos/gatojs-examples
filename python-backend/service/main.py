import os
from http import HTTPStatus
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from standardwebhooks import Webhook
from starlette.exceptions import HTTPException

from database import create_tables, remember_webhook_id, transaction
from gato_auth import GatoAuth, GatoCall, error_response, gato_call
from reports import ApiError, Reports, once

create_tables()
app = FastAPI(title="Reports", openapi_url=None)

Call = Annotated[GatoCall, Depends(gato_call)]


class NewReport(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class Report(BaseModel):
    id: str
    title: str


@app.get("/v1/reports")
def list_reports(call: Call) -> list[Report]:
    with transaction() as db:
        return Reports(db, call).list()


@app.get("/v1/reports/{report_id}")
def get_report(report_id: str, call: Call) -> Report:
    with transaction() as db:
        return Reports(db, call).get(report_id)


@app.post("/v1/reports", status_code=201)
def create_report(new: NewReport, call: Call) -> Report:
    with transaction() as db:
        return once(db, call, lambda: Reports(db, call).create(new.title))


@app.delete("/v1/organization-data", status_code=204)
def delete_organization_data(call: Call) -> None:
    with transaction() as db:
        Reports(db, call).delete_everything()


@app.exception_handler(ApiError)
def handle_api_error(request: Request, error: ApiError) -> JSONResponse:
    return error_response(error.status, error.code)


@app.exception_handler(RequestValidationError)
def handle_invalid_input(
    request: Request, error: RequestValidationError
) -> JSONResponse:
    return error_response(422, "invalid-input")


@app.exception_handler(HTTPException)
def handle_http_error(request: Request, error: HTTPException) -> JSONResponse:
    phrase = HTTPStatus(error.status_code).phrase
    return error_response(error.status_code, phrase.lower().replace(" ", "-"))


# Add this middleware last. The last one added runs first.
app.add_middleware(
    GatoAuth,
    service="reports",
    webhook=Webhook(os.environ["REPORTS_SERVICE_SECRET"]),
    remember=remember_webhook_id,
)
