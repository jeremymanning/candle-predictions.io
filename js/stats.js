/**
 * Shared statistics functions for candle-predictions.io
 */

/**
 * Calculate ranks for an array of values (handles ties with average rank)
 * @param {number[]} arr - Array of values to rank
 * @returns {number[]} Array of ranks (1-based)
 */
function getRanks(arr) {
    const sorted = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const ranks = Array(arr.length);
    for (let i = 0; i < sorted.length; i++) {
        let j = i;
        while (j < sorted.length - 1 && sorted[j].v === sorted[j + 1].v) j++;
        const avg = (i + j) / 2 + 1;
        for (let k = i; k <= j; k++) ranks[sorted[k].i] = avg;
        i = j;
    }
    return ranks;
}

/**
 * Calculate Spearman rank correlation coefficient between two arrays
 * @param {number[]} x - First array
 * @param {number[]} y - Second array
 * @returns {number} Correlation coefficient (-1 to 1)
 */
function spearman(x, y) {
    const n = x.length;
    const xr = getRanks(x);
    const yr = getRanks(y);
    let d2 = 0;
    for (let i = 0; i < n; i++) d2 += (xr[i] - yr[i]) ** 2;
    return 1 - (6 * d2) / (n * (n * n - 1));
}

/**
 * Count exact matches between two arrays at same positions
 * @param {number[]} a - First array
 * @param {number[]} b - Second array
 * @returns {number} Number of positions where values match
 */
function exactMatches(a, b) {
    return a.reduce((c, v, i) => c + (v === b[i] ? 1 : 0), 0);
}

/**
 * Calculate total score for a person across all menorahs
 * @param {string} person - Person name
 * @param {Object} data - Data object with menorah predictions
 * @param {string[]} menorahs - Array of menorah names
 * @returns {number} Total exact matches
 */
function totalScore(person, data, menorahs) {
    return menorahs.reduce((t, m) => t + exactMatches(data[m][person], data[m].Observed), 0);
}

/**
 * Rank people by average correlation with the observed burn order, using exact
 * matches as the tiebreaker. Correlations are compared as displayed (3 decimals).
 * Menorahs with missing values are left out of a person's average.
 * @param {string[]} people - People names
 * @param {Object} data - Data object with menorah predictions
 * @param {string[]} menorahs - Menorah names to score
 * @returns {{p: string, rho: number|null, s: number, place: number}[]} Best first;
 *   s = exact matches, place = 0-based rank (shared only if both measures tie)
 */
function standings(people, data, menorahs) {
    const complete = a => Array.isArray(a) && a.length === 9 && a.every(v => v !== null);
    const rows = people.map(p => {
        const rhos = [];
        let s = 0;
        menorahs.forEach(m => {
            const pred = data[m][p] || [], obs = data[m].Observed || [];
            s += pred.filter((v, i) => v !== null && v === obs[i]).length;
            if (complete(pred) && complete(obs)) rhos.push(spearman(pred, obs));
        });
        const rho = rhos.length ? rhos.reduce((a, b) => a + b, 0) / rhos.length : null;
        return { p, rho: rho === null ? null : Number(rho.toFixed(3)), s };
    });
    const key = x => x.rho === null ? -2 : x.rho;
    rows.sort((a, b) => key(b) - key(a) || b.s - a.s);
    return rows.map(x => ({ ...x, place: rows.findIndex(y => y.rho === x.rho && y.s === x.s) }));
}

/**
 * Calculate position accuracy across all menorahs and people
 * @param {number} pos - Candle position index (0-8)
 * @param {Object} data - Data object
 * @param {string[]} menorahs - Menorah names
 * @param {string[]} people - People names
 * @returns {{c: number, t: number}} Count and total
 */
function posAccuracy(pos, data, menorahs, people) {
    let c = 0, t = 0;
    menorahs.forEach(m => people.forEach(p => {
        t++;
        if (data[m][p][pos] === data[m].Observed[pos]) c++;
    }));
    return { c, t };
}

/**
 * Export data to CSV format
 * @param {Object} data - Prediction data
 * @param {Object[]} menorahs - Menorah objects with name and emoji
 * @param {string[]} people - People names
 * @returns {string} CSV content
 */
function exportToCSV(data, menorahs, people) {
    const positions = ['S', '1', '2', '3', '4', '5', '6', '7', '8'];
    let csv = 'menorah,person,' + positions.join(',') + '\n';

    menorahs.forEach(m => {
        const name = typeof m === 'string' ? m : m.name;
        [...people, 'Observed'].forEach(p => {
            const values = data[name][p];
            if (values && values.some(v => v !== null)) {
                csv += `${name},${p},${values.join(',')}\n`;
            }
        });
    });

    return csv;
}

/**
 * Export data to JSON format
 * @param {Object} data - Prediction data
 * @param {Object[]} menorahs - Menorah objects
 * @param {string[]} people - People names
 * @returns {string} JSON string
 */
function exportToJSON(data, menorahs, people) {
    return JSON.stringify({
        menorahs: menorahs,
        people: people,
        predictions: data
    }, null, 2);
}

/**
 * Download a file with given content
 * @param {string} content - File content
 * @param {string} filename - Name for downloaded file
 * @param {string} mimeType - MIME type
 */
function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Export for module usage (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        getRanks,
        spearman,
        exactMatches,
        totalScore,
        standings,
        posAccuracy,
        exportToCSV,
        exportToJSON,
        downloadFile
    };
}
