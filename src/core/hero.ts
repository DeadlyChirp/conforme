/** The twelve lines of the opening. They never change. What they are for does. `lire` takes the instruction as a parameter, so the same code serves every use. */
export const HERO_FILE = "lire.py";
export const HERO_CODE = `from openai import OpenAI

client = OpenAI()

def lire(consigne, entree):
    sortie = client.responses.create(
        model="gpt-5-mini",
        instructions=consigne,
        input=entree,
    )
    avis, note = sortie.output_text.split("|")
    return avis if int(note) >= 10 else None
`;
