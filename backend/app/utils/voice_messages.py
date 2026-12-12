from dataclasses import dataclass

from app.schemas.crop_report import REPORT_FIELDS, CropReport
from app.utils.languages import normalize_language


@dataclass(frozen=True)
class VoiceMessages:
    labels: tuple[str, ...]
    ask: str
    confirm: str
    completed: str
    urgent: str
    unknown: str
    confirmations: tuple[str, ...]


MESSAGES = {
    "en-IN": VoiceMessages(
        labels=(
            "Crop",
            "Sowing date",
            "Growth stage",
            "Symptoms",
            "Affected area",
            "Duration",
        ),
        ask="Please tell me the following: {field}.",
        confirm="Is this report correct? Say yes to confirm or tell me a correction.",
        completed="Your report has been confirmed.",
        urgent="Contact your local agriculture officer now.",
        unknown="Not provided",
        confirmations=("yes", "correct", "confirm", "yes confirm"),
    ),
    "hi-IN": VoiceMessages(
        labels=(
            "फसल",
            "बुवाई की तारीख",
            "फसल की वर्तमान अवस्था",
            "लक्षण",
            "प्रभावित क्षेत्र",
            "लक्षणों की अवधि",
        ),
        ask="कृपया यह जानकारी बताएं: {field}।",
        confirm="क्या यह जानकारी सही है? पुष्टि के लिए हाँ कहें या सुधार बताएं।",
        completed="आपकी रिपोर्ट की पुष्टि हो गई है।",
        urgent="अभी अपने स्थानीय कृषि अधिकारी से संपर्क करें।",
        unknown="जानकारी उपलब्ध नहीं है",
        confirmations=("हाँ", "हां", "haan", "han", "sahi hai"),
    ),
    "mr-IN": VoiceMessages(
        labels=(
            "पीक",
            "पेरणीची तारीख",
            "पिकाची सध्याची अवस्था",
            "लक्षणे",
            "प्रभावित क्षेत्र",
            "लक्षणांचा कालावधी",
        ),
        ask="कृपया ही माहिती सांगा: {field}.",
        confirm="ही माहिती बरोबर आहे का? पुष्टीसाठी हो म्हणा किंवा दुरुस्ती सांगा.",
        completed="तुमच्या अहवालाची पुष्टी झाली आहे.",
        urgent="आपल्या स्थानिक कृषी अधिकाऱ्यांशी तात्काळ संपर्क साधा.",
        unknown="माहिती उपलब्ध नाही",
        confirmations=("हो", "होय", "ho", "hoy", "barobar"),
    ),
    "bn-IN": VoiceMessages(
        labels=(
            "ফসল",
            "বপনের তারিখ",
            "বৃদ্ধির পর্যায়",
            "লক্ষণ",
            "আক্রান্ত এলাকা",
            "লক্ষণগুলির সময়কাল",
        ),
        ask="অনুগ্রহ করে এই তথ্য জানান: {field}।",
        confirm="তথ্য কি সঠিক? নিশ্চিত করতে হ্যাঁ বলুন অথবা সংশোধন জানান।",
        completed="আপনার রিপোর্ট নিশ্চিত করা হয়েছে।",
        urgent="এখনই আপনার স্থানীয় কৃষি কর্মকর্তার সঙ্গে যোগাযোগ করুন।",
        unknown="তথ্য দেওয়া হয়নি",
        confirmations=("হ্যাঁ", "ঠিক আছে", "haan"),
    ),
    "gu-IN": VoiceMessages(
        labels=(
            "પાક",
            "વાવણીની તારીખ",
            "પાકની વૃદ્ધિનો તબક્કો",
            "લક્ષણો",
            "અસરગ્રસ્ત વિસ્તાર",
            "લક્ષણોની અવધિ",
        ),
        ask="કૃપા કરીને આ માહિતી આપો: {field}.",
        confirm="શું આ માહિતી સાચી છે? હા કહો અથવા સુધારો જણાવો.",
        completed="તમારા અહેવાલની પુષ્ટિ થઈ છે.",
        urgent="હમણાં જ તમારા સ્થાનિક કૃષિ અધિકારીનો સંપર્ક કરો.",
        unknown="માહિતી ઉપલબ્ધ નથી",
        confirmations=("હા", "સાચું છે", "haa"),
    ),
    "kn-IN": VoiceMessages(
        labels=(
            "ಬೆಳೆ",
            "ಬಿತ್ತನೆಯ ದಿನಾಂಕ",
            "ಬೆಳವಣಿಗೆಯ ಹಂತ",
            "ಲಕ್ಷಣಗಳು",
            "ಪೀಡಿತ ಪ್ರದೇಶ",
            "ಲಕ್ಷಣಗಳ ಅವಧಿ",
        ),
        ask="ದಯವಿಟ್ಟು ಈ ಮಾಹಿತಿಯನ್ನು ನೀಡಿ: {field}.",
        confirm="ಈ ಮಾಹಿತಿ ಸರಿಯಾಗಿದೆಯೇ? ಹೌದು ಎಂದು ಹೇಳಿ ಅಥವಾ ತಿದ್ದುಪಡಿ ತಿಳಿಸಿ.",
        completed="ನಿಮ್ಮ ವರದಿಯನ್ನು ದೃಢೀಕರಿಸಲಾಗಿದೆ.",
        urgent="ಈಗಲೇ ನಿಮ್ಮ ಸ್ಥಳೀಯ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
        unknown="ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ",
        confirmations=("ಹೌದು", "ಸರಿ", "haudu"),
    ),
    "ml-IN": VoiceMessages(
        labels=(
            "വിള",
            "വിതച്ച തീയതി",
            "വളർച്ചയുടെ ഘട്ടം",
            "ലക്ഷണങ്ങൾ",
            "ബാധിച്ച പ്രദേശം",
            "ലക്ഷണങ്ങളുടെ കാലയളവ്",
        ),
        ask="ദയവായി ഈ വിവരം നൽകുക: {field}.",
        confirm="ഈ വിവരം ശരിയാണോ? അതെ എന്ന് പറയുക അല്ലെങ്കിൽ തിരുത്തൽ അറിയിക്കുക.",
        completed="നിങ്ങളുടെ റിപ്പോർട്ട് സ്ഥിരീകരിച്ചു.",
        urgent="ഉടൻ തന്നെ നിങ്ങളുടെ പ്രാദേശിക കൃഷി ഉദ്യോഗസ്ഥനെ ബന്ധപ്പെടുക.",
        unknown="വിവരം ലഭ്യമല്ല",
        confirmations=("അതെ", "ശരി", "athe"),
    ),
    "pa-IN": VoiceMessages(
        labels=(
            "ਫ਼ਸਲ",
            "ਬਿਜਾਈ ਦੀ ਮਿਤੀ",
            "ਵਾਧੇ ਦਾ ਪੜਾਅ",
            "ਲੱਛਣ",
            "ਪ੍ਰਭਾਵਿਤ ਖੇਤਰ",
            "ਲੱਛਣਾਂ ਦੀ ਮਿਆਦ",
        ),
        ask="ਕਿਰਪਾ ਕਰਕੇ ਇਹ ਜਾਣਕਾਰੀ ਦਿਓ: {field}।",
        confirm="ਕੀ ਜਾਣਕਾਰੀ ਸਹੀ ਹੈ? ਹਾਂ ਕਹੋ ਜਾਂ ਸੁਧਾਰ ਦੱਸੋ।",
        completed="ਤੁਹਾਡੀ ਰਿਪੋਰਟ ਦੀ ਪੁਸ਼ਟੀ ਹੋ ਗਈ ਹੈ।",
        urgent="ਹੁਣੇ ਆਪਣੇ ਸਥਾਨਕ ਖੇਤੀਬਾੜੀ ਅਧਿਕਾਰੀ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।",
        unknown="ਜਾਣਕਾਰੀ ਉਪਲਬਧ ਨਹੀਂ ਹੈ",
        confirmations=("ਹਾਂ", "ਸਹੀ ਹੈ", "haan"),
    ),
    "ta-IN": VoiceMessages(
        labels=(
            "பயிர்",
            "விதைத்த தேதி",
            "வளர்ச்சி நிலை",
            "அறிகுறிகள்",
            "பாதிக்கப்பட்ட பகுதி",
            "அறிகுறிகளின் கால அளவு",
        ),
        ask="தயவுசெய்து இந்தத் தகவலை தெரிவிக்கவும்: {field}.",
        confirm="இந்தத் தகவல் சரியா? ஆம் என்று சொல்லுங்கள் அல்லது திருத்தத்தைக் கூறுங்கள்.",
        completed="உங்கள் அறிக்கை உறுதிப்படுத்தப்பட்டது.",
        urgent="உடனடியாக உங்கள் உள்ளூர் வேளாண்மை அதிகாரியைத் தொடர்பு கொள்ளுங்கள்.",
        unknown="தகவல் கிடைக்கவில்லை",
        confirmations=("ஆம்", "சரி", "aam"),
    ),
    "te-IN": VoiceMessages(
        labels=(
            "పంట",
            "విత్తిన తేదీ",
            "పెరుగుదల దశ",
            "లక్షణాలు",
            "ప్రభావిత ప్రాంతం",
            "లక్షణాల వ్యవధి",
        ),
        ask="దయచేసి ఈ సమాచారం అందించండి: {field}.",
        confirm="ఈ సమాచారం సరైనదేనా? అవును అని చెప్పండి లేదా సవరణను తెలియజేయండి.",
        completed="మీ నివేదిక నిర్ధారించబడింది.",
        urgent="వెంటనే మీ స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.",
        unknown="సమాచారం అందుబాటులో లేదు",
        confirmations=("అవును", "సరే", "avunu"),
    ),
}


def get_messages(language: str) -> VoiceMessages:
    return MESSAGES[normalize_language(language)]


def is_confirmation(
    text: str,
    language: str,
) -> bool:
    normalized = " ".join(text.strip().casefold().split()).rstrip(".!?।").strip()

    messages = get_messages(language)

    allowed = {phrase.casefold() for phrase in messages.confirmations}

    return normalized in allowed or normalized == "yes"


def build_question(
    field: str,
    language: str,
) -> str:
    messages = get_messages(language)

    index = REPORT_FIELDS.index(field)

    return messages.ask.format(field=messages.labels[index])


def build_readback(
    report: CropReport,
    language: str,
) -> str:
    messages = get_messages(language)

    parts = []

    for field, label in zip(
        REPORT_FIELDS,
        messages.labels,
        strict=True,
    ):
        value = getattr(report, field) or messages.unknown

        parts.append(f"{label}: {value}.")

    return " ".join(parts)
