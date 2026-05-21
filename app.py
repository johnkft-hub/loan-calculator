import json
from pathlib import Path
from flask import Flask, render_template, jsonify

app = Flask(__name__)

RATES_FILE = Path(__file__).parent / "data" / "rates.json"


def load_rates() -> dict:
    with open(RATES_FILE, encoding="utf-8") as f:
        return json.load(f)


@app.route("/")
def index():
    rates = load_rates()
    return render_template("index.html", updated=rates["updated"])


@app.route("/api/rates")
def api_rates():
    return jsonify(load_rates())


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
