import re

NUMBER_WORDS = {
    "one": "1",
    "two": "2",
    "three": "3",
    "four": "4",
    "five": "5",
    "six": "6",
    "seven": "7",
    "eight": "8",
    "nine": "9",
    "ten": "10",
    "ek": "1",
    "do": "2",
    "don": "2",
    "teen": "3",
    "tin": "3",
    "char": "4",
    "chaar": "4",
    "paanch": "5",
    "pach": "5",
}


QUANTITY_PATTERN = re.compile(
    r"\b(" + "|".join(NUMBER_WORDS) + r")(?=\s+(?:acres?|ekar|hectares?|days?|"
    r"weeks?|months?|divas|din|hafte)\b)",
    re.IGNORECASE,
)


def normalize_quantity(value: str | None) -> str | None:

    if value is None:
        return None

    return QUANTITY_PATTERN.sub(
        lambda match: NUMBER_WORDS[match.group(0).lower()],
        value.strip(),
    )
