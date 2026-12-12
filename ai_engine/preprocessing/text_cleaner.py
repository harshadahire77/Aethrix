import re
import unicodedata


def clean_text(text):

    if not isinstance(text, str):
        raise TypeError("Input must be a string")

    # Normalize Unicode characters
    text = unicodedata.normalize("NFC", text)

    # Convert to lowercase
    text = text.casefold()

    # Remove URLs
    text = re.sub(r"https?://\S+|www\.\S+", " ", text)

    # Remove email addresses
    text = re.sub(r"\S+@\S+", " ", text)

    # Remove extra spaces
    text = re.sub(r"\s+", " ", text)

    return text.strip()
