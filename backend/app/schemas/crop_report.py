from pydantic import BaseModel, ConfigDict, field_validator

REPORT_FIELDS = (
    "crop",
    "sowing_date",
    "growth_stage",
    "symptom",
    "area_affected",
    "since_when",
)


class CropReport(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        str_strip_whitespace=True,
    )

    crop: str | None
    sowing_date: str | None
    growth_stage: str | None
    symptom: str | None
    area_affected: str | None
    since_when: str | None

    @field_validator("*")
    @classmethod
    def normalize_missing_values(cls, value):

        if value is None:
            return None

        value = value.strip()

        if value.lower() in {
            "",
            "unknown",
            "not provided",
            "not mentioned",
            "n/a",
            "null",
            "none",
        }:
            return None

        if len(value) > 1000:
            raise ValueError("Report field is too long.")

        return value

    @property
    def missing_fields(self) -> list[str]:

        return [field for field in REPORT_FIELDS if getattr(self, field) is None]

    @property
    def completed_fields(self) -> int:

        return len(REPORT_FIELDS) - len(self.missing_fields)

    @property
    def completeness(self) -> float:

        return round(
            self.completed_fields / len(REPORT_FIELDS) * 100,
            2,
        )

    @property
    def is_complete(self) -> bool:

        return not self.missing_fields


class ExtractionResult(BaseModel):
    success: bool = True

    model: str

    report: CropReport

    missing_fields: list[str]

    completed_fields: int

    completeness: float

    is_complete: bool

    next_question: str | None
