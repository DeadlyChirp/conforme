from langchain_core.tools import tool
@tool  #@ tool
def meteo(ville: str) -> str:
    """Donne la météo."""
    return "soleil"
