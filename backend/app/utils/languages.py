SUPPORTED_LANGUAGES = {
    "en-IN": "English",
    "hi-IN": "Hindi",
    "mr-IN": "Marathi",
    "bn-IN": "Bengali",
    "gu-IN": "Gujarati",
    "kn-IN": "Kannada",
    "ml-IN": "Malayalam",
    "pa-IN": "Punjabi",
    "ta-IN": "Tamil",
    "te-IN": "Telugu",
}


LANGUAGE_ALIASES = {code.split("-")[0]: code for code in SUPPORTED_LANGUAGES}


DEFAULT_LANGUAGE = "en-IN"


def normalize_language(language: str) -> str:
    language = language.strip().replace("_", "-").lower()

    if language in LANGUAGE_ALIASES:
        return LANGUAGE_ALIASES[language]

    for code in SUPPORTED_LANGUAGES:
        if code.lower() == language:
            return code

    raise ValueError("Unsupported language.")


def get_language_name(language: str) -> str:
    code = normalize_language(language)

    return SUPPORTED_LANGUAGES[code]
