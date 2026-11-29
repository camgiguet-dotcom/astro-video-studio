"""Voix off gratuite (Edge TTS) + timings mot par mot.
Usage: python3 scripts/tts.py story.json  -> public/voice.mp3 + public/words.json
story.json = {"voice": "...", "rate": "+5%", "scenes": [{"id": "intro", "text": "..."}]}
"""
import asyncio, json, sys, edge_tts

async def main(path):
    story = json.load(open(path))
    words, scene_starts = [], []
    text = " ".join(s["text"] for s in story["scenes"])
    comm = edge_tts.Communicate(text, story.get("voice", "fr-FR-RemyMultilingualNeural"),
                                rate=story.get("rate", "+0%"), boundary="WordBoundary")
    with open(f"public/{OUT}.mp3", "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"w": chunk["text"], "start": chunk["offset"] / 1e7,
                              "end": (chunk["offset"] + chunk["duration"]) / 1e7})
    # rattacher chaque mot a sa scene (comptage des mots du texte de chaque scene)
    i = 0
    for s in story["scenes"]:
        n = len([w for w in s["text"].replace("'", "' ").split() if any(c.isalnum() for c in w)])
        scene_starts.append({"id": s["id"], "start": words[min(i, len(words)-1)]["start"]})
        i += n
    json.dump({"words": words, "scenes": scene_starts, "duration": words[-1]["end"] + 1.2,
               "title": story.get("title", "")}, open(f"public/{OUT}.json", "w"), ensure_ascii=False, indent=1)
    print(len(words), "mots,", round(words[-1]["end"], 1), "s")

OUT = sys.argv[2] if len(sys.argv) > 2 else "voice"
asyncio.run(main(sys.argv[1]))
