require("dotenv").config();

const ALIAS = process.env.KUNNA_ALIAS;
const KUNNA_URL = process.env.KUNNA_URL;
const KUNNA_TOKEN = process.env.TOKEN;

const DAY_MS = 24 * 60 * 60 * 1000;

function targetDate() {
    const now = new Date();
    const target = new Date(now);

    if (now.getHours() >= 23) {
        target.setDate(target.getDate() + 1);
    }

    return target;
}

function processMeasurements(data) {
    const timestampId = data.columns.indexOf("timestamp");
    const valueId = data.columns.indexOf("value");
    const magnitudeId = data.columns.indexOf("magnitude");

    const filteredRows = data.values.filter(
        (row) => row[magnitudeId] === "electricityfacility",
    );

    const transformed = filteredRows.map((row) => ({
        timestamp: row[timestampId],
        valor: row[valueId],
    }));

    const sorted = transformed.sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp),
    );

    return sorted;
}

async function acquireSample() {
    const target = targetDate();
    const timeEnd = new Date(target.getTime() - 1 * DAY_MS);
    const timeStart = new Date(timeEnd.getTime() - 3 * DAY_MS);

    const data = await fetchKunna(timeStart, timeEnd);
    const valores = processMeasurements(data);

    console.log("Valores KUNNA:", valores);

    const hora = target.getHours();
    const dia_semana = target.getDay() + 1;
    const mes = target.getMonth() + 1;
    const dia_mes = target.getDate();

    const features = [
        valores[0].valor,
        valores[1].valor,
        valores[2].valor,
        hora,
        dia_semana,
        mes,
        dia_mes,
    ];

    const measurements = valores.slice(0, 3).map((item) => ({
        timestamp: item.timestamp,
        consumption: item.valor,
    }));

    return {
        source: "KUNNA",
        deviceId: ALIAS,
        magnitude: "electricityfacility",
        metric: "kWh",
        timeStart: timeStart,
        timeEnd: timeEnd,
        predictionDate: target,
        measurements: measurements,
        features: features,
        featureCount: features.length,
    };
}

async function fetchKunna(timeStart, timeEnd) {
    const url = KUNNA_URL;
    const headers = {
        "Content-Type": "application/json",
        "x-token-open-api": KUNNA_TOKEN,
    };
    const body = {
        time_range: {
            start: timeStart.toISOString(),
            end: timeEnd.toISOString(),
        },
        aggregation: {
            operations: "sum",
            interval_minutes: 1440,
            group_by: "device_id",
        },
        filters: [
            {
                field: "device_id",
                values: [ALIAS],
            },
        ],
        export_format: "json",
    };

    const response = await fetch(url, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        console.log(`KUNNA_BAD_STATUS:${await response.text()}`);
        throw new Error(`KUNNA_BAD_STATUS:${response.status}`);
    }

    const json = await response.json();
    const records = json?.data?.records;
    if (!Array.isArray(records)) {
        throw new Error("KUNNA_INVALID_RESULT");
    }

    const columns = records.length > 0 ? Object.keys(records[0]) : [];
    const values = records.map((row) => columns.map((c) => row[c]));
    return { columns, values };
}

module.exports = {
    acquireSample,
    targetDate,
    processMeasurements,
};
