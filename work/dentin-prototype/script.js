
// Dentin — Dental Visit Prototype

const STORAGE_KEY = "dentin-demo-visits-v1";

const PLAN_STORAGE_KEY = "dentin-demo-insurance-v1";

const defaultPlan = {
    name: "Demo insurance plan",
    allowance: 1000,
    start: "2026-01-01",
    end: "2026-12-31"
};

function loadInsurancePlan() {

    try {

        const stored = localStorage.getItem(
            PLAN_STORAGE_KEY
        );

        if (stored) {
            return JSON.parse(stored);
        }

    } catch (error) {

        console.warn("Insurance plan unavailable.");

    }

    return { ...defaultPlan };
}

let insurancePlan = loadInsurancePlan();


const demoVisits = [
    {
        id: "demo-001",
        date: "2026-12-15",
        type: "Routine cleaning",
        clinic: "Demo Dental Clinic",
        tooth: "",
        total: 225,
        insurance: 180,
        notes: "",
        advice: ""
    },
    {
        id: "demo-002",
        date: "2026-09-18",
        type: "Dental filling",
        clinic: "Demo Dental Clinic",
        tooth: "16",
        total: 350,
        insurance: 245,
        notes: "",
        advice: ""
    },
    {
        id: "demo-003",
        date: "2026-06-22",
        type: "Dental treatment",
        clinic: "Demo Dental Clinic",
        tooth: "",
        total: 675,
        insurance: 375,
        notes: "",
        advice: ""
    }
];

function loadVisits() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (error) {
        console.warn("Local storage unavailable.", error);
    }

    return demoVisits.map(visit => ({ ...visit }));
}

let visits = loadVisits();
let editingVisitId = null;

const dialog = document.querySelector("#visit-dialog");
const form = document.querySelector("#visit-form");

const totalInput = document.querySelector("#total-cost");
const insuranceInput = document.querySelector("#insurance-paid");

function money(amount) {
    return new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: "CAD"
    }).format(amount);
}

function formatDate(date, options) {
    return new Date(date + "T12:00:00")
        .toLocaleDateString("en-CA", options);
}

function calculatePersonalCost() {
    const total = Number(totalInput.value);
    const insurance = Number(insuranceInput.value);
if (!validateClaim()) {
    form.reportValidity();
    return;
}
    insuranceInput.setCustomValidity(
        insurance > total
            ? "Insurance paid cannot exceed total cost."
            : ""
    );

    document.querySelector("#personal-cost").textContent =
        money(Math.max(0, total - insurance));
}

totalInput.addEventListener("input", calculatePersonalCost);
insuranceInput.addEventListener("input", calculatePersonalCost);

document.querySelector("#add-visit")
    .addEventListener("click", () => {

        editingVisitId = null;

form.reset();

dialog.querySelector("h2").textContent =
    "A visit to remember.";

form.querySelector('[type="submit"]').textContent =
    "Save dental visit";

const now = new Date();

        document.querySelector("#visit-date").value =
            `${now.getFullYear()}-${String(now.getMonth() + 1)
                .padStart(2, "0")}-${String(now.getDate())
                .padStart(2, "0")}`;

        calculatePersonalCost();
        dialog.showModal();
    });

document.querySelector("#close-visit")
    .addEventListener("click", () => dialog.close());

form.addEventListener("submit", event => {

    event.preventDefault();
    const treatmentArea = document.querySelector(
    'input[name="treatment-area"]:checked'
).value;

if (treatmentArea === "specific" &&
    !document.querySelector("#tooth-number").value) {

    alert(
        "Please select at least one tooth, " +
        "or choose another treatment area."
    );

    return;
}
    const total = Number(totalInput.value);
    const insurance = Number(insuranceInput.value);

    if (!form.checkValidity() ||
        total < 0 ||
        insurance < 0 ||
        insurance > total) {
        form.reportValidity();
        return;
    }

    const visit = {
        id: editingVisitId || String(Date.now()),
        date: document.querySelector("#visit-date").value,
        type: document.querySelector("#visit-type").value,
        clinic: document.querySelector("#clinic-name").value,
        tooth: document.querySelector("#tooth-number").value,
        area: document.querySelector(
            'input[name="treatment-area"]:checked'
        ).value,
        total: total,
        insurance: insurance,
        expectedInsurance: getExpectedInsurance(),

claimStatus: document.querySelector(
    "#claim-status"
).value,
        notes: document.querySelector("#visit-notes").value,
        advice: document.querySelector("#dentist-advice").value
    };

    
if (editingVisitId !== null) {

    visits = visits.map(existingVisit =>
        existingVisit.id === editingVisitId
            ? visit
            : existingVisit
    );

} else {

    visits.push(visit);

}

editingVisitId = null;


    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(visits)
        );
    } catch (error) {
        alert("Record added for this session only. Local storage is unavailable.");
    }

    renderPage();
    dialog.close();
    form.reset();
});

function renderArchive() {

    const list = document.querySelector(".visit-list");
    list.replaceChildren();

    const sorted = [...visits].sort(
        (a, b) => b.date.localeCompare(a.date)
    );

    sorted.forEach(visit => {

        const row = document.createElement("article");
        row.className = "visit-row";

        const date = document.createElement("time");
        date.dateTime = visit.date;
        date.textContent = formatDate(visit.date, {
            day: "numeric",
            month: "short",
            year: "numeric"
        }).toUpperCase();

        const detail = document.createElement("div");

        const title = document.createElement("h3");

const openButton = document.createElement("button");

openButton.type = "button";
openButton.className = "visit-open";
openButton.textContent = visit.type;

openButton.addEventListener("click", () => {
    openReport(visit);
});

title.appendChild(openButton);

        const description = document.createElement("p");
        description.textContent = [
    visit.clinic,
    describeTreatmentArea(visit)
].filter(Boolean).join(" · ");

        detail.append(title, description);

        const cost = document.createElement("span");
        cost.textContent =
            `${money(visit.total - visit.insurance)} paid`;

        row.append(date, detail, cost);
        list.appendChild(row);
    });
}

function renderWallet() {

    // Prototype assumes a calendar-year insurance plan.
    const currentYear = String(new Date().getFullYear());

    const yearlyVisits = visits.filter(
        visit => visit.date.startsWith(currentYear)
    );

    const total = yearlyVisits.reduce(
        (sum, visit) => sum + visit.total, 0
    );

    const insurance = yearlyVisits.reduce(
        (sum, visit) => sum + visit.insurance, 0
    );

    const personal = total - insurance;

    
const planVisits = visits.filter(visit =>
    visit.date >= insurancePlan.start &&
    visit.date <= insurancePlan.end
);

const planReimbursement = planVisits.reduce(
    (sum, visit) => sum + visit.insurance,
    0
);

const remaining = Math.max(
    0,
    insurancePlan.allowance - planReimbursement
);


    const overview = document.querySelectorAll(
        ".overview-item"
    );

    overview[1].querySelector(".large-number").textContent =
        money(personal);

    overview[1].querySelector(".eyebrow").textContent =
        `OUT-OF-POCKET / ${currentYear}`;

    overview[2].querySelector(".large-number").textContent =
        money(remaining);

    document.querySelector(
        ".wallet-total .large-number"
    ).textContent = money(total);

    document.querySelector(
        ".wallet-total p:last-child"
    ).textContent = `${currentYear} · CAD`;

    const labels = document.querySelectorAll(
        ".expense-label strong"
    );

    labels[0].textContent = money(insurance);
    labels[1].textContent = money(personal);
    labels[2].textContent = money(insurancePlan.allowance);

renderInsurancePlan();

    const insurancePercent =
        total > 0 ? insurance / total * 100 : 0;

    document.querySelector(".insurance-part")
        .style.width = `${insurancePercent}%`;

    document.querySelector(".personal-part")
        .style.width =
            `${total > 0 ? 100 - insurancePercent : 0}%`;
}

function renderLatestVisit() {

    const latest = [...visits].sort(
        (a, b) => b.date.localeCompare(a.date)
    )[0];

    
if (!latest) {

    const first =
        document.querySelector(".overview-item");

    first.querySelector(".large-number")
        .textContent = "—";

    first.querySelector(
        "p:not(.eyebrow):not(.large-number)"
    ).textContent = "No visits recorded";

    return;
}


    const first = document.querySelector(".overview-item");

    first.querySelector(".large-number").textContent =
        formatDate(latest.date, {
            month: "short",
            day: "numeric"
        });

    first.querySelector(
        "p:not(.eyebrow):not(.large-number)"
    ).textContent = latest.type;
}

function renderPage() {
    renderArchive();
    renderWallet();
    renderLatestVisit();

    if (document.querySelector("#tooth-map svg")) {
        renderToothMap();
    }
}

renderPage();


// Dental Visit Report

const reportDialog =
    document.querySelector("#report-dialog");

const reportContent =
    document.querySelector("#report-content");

let selectedVisit = null;

const relatedTopics = {
    "Routine cleaning":
        "Why do gums sometimes bleed during dental cleaning?",

    "Dental examination":
        "What can a routine dental examination tell us?",

    "Dental filling":
        "Why can cavities develop around existing fillings?",

    "Root canal":
        "What happens to a tooth after root canal treatment?",

    "Extraction":
        "What happens during healing after a tooth extraction?",

    "Orthodontic appointment":
        "How does orthodontic treatment affect everyday oral care?"
};

function openReport(visit) {

    selectedVisit = visit;

    document.querySelector("#report-title")
        .textContent = visit.type;

    document.querySelector("#report-date")
        .textContent = formatDate(visit.date, {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).toUpperCase();

    document.querySelector("#report-clinic")
        .textContent = visit.clinic || "Clinic not recorded";

    renderReport("overview");

    reportDialog.showModal();
}

function addReportSection(label, heading, content, className = "") {

    const section = document.createElement("section");
    section.className = "report-section";

    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = label;

    const title = document.createElement("h3");
    title.textContent = heading;

    const paragraph = document.createElement("p");

    paragraph.className = className;

    paragraph.textContent =
        content || "Not recorded.";

    if (!content) {
        paragraph.classList.add("report-empty");
    }

    section.append(eyebrow, title, paragraph);

    reportContent.appendChild(section);

    return section;
}

function renderReport(tab) {

    if (!selectedVisit) return;

    const visit = selectedVisit;

    reportContent.replaceChildren();

    document.querySelectorAll("[data-report-tab]")
        .forEach(button => {
            button.setAttribute(
                "aria-pressed",
                String(button.dataset.reportTab === tab)
            );
        });

    if (tab === "overview") {

        addReportSection(
    "01 / THE APPOINTMENT",
    "Visit details",
    [
        visit.type,
        visit.clinic,
        describeTreatmentArea(visit)
    ].filter(Boolean).join("\n")
);

        addReportSection(
            "02 / AFTER THE APPOINTMENT",
            "Dentist's recommendations",
            visit.advice
        );

        addReportSection(
            "03 / WORTH KNOWING",
            "Related reading",
            relatedTopics[visit.type] ||
                "How can I better understand my dental care?"
        );

        const notice = document.createElement("p");

        notice.className = "form-notice";

        notice.textContent =
            "Suggested reading topic. Scientific content is pending review.";

        reportContent.appendChild(notice);
    }

    if (tab === "diary") {

        addReportSection(
            "01 / PERSONAL DIARY",
            "In your own words",
            visit.notes,
            "report-note"
        );

        addReportSection(
            "02 / FOLLOW-UP",
            "Recommendations to remember",
            visit.advice
        );
    }

    if (tab === "expenses") {

        addReportSection(
            "01 / TOTAL COST",
            "The cost of this visit",
            money(visit.total),
            "report-amount"
        );

        const section = document.createElement("section");
        section.className = "report-section";

        const bar = document.createElement("div");
        bar.className = "expense-bar";

        const insurancePart = document.createElement("div");
        insurancePart.className = "insurance-part";

        const personalPart = document.createElement("div");
        personalPart.className = "personal-part";

        const insurancePercent = visit.total > 0
            ? visit.insurance / visit.total * 100
            : 0;

        insurancePart.style.width =
            `${insurancePercent}%`;

        personalPart.style.width =
            `${visit.total > 0 ? 100 - insurancePercent : 0}%`;

        bar.append(insurancePart, personalPart);
        section.appendChild(bar);

       const amounts = [

    ["Reimbursement received", visit.insurance],

    ["Current net cost",
        visit.total - visit.insurance],

    ["Expected but not received",
        getPendingInsurance(visit)],

    ["Estimated final personal cost",
        visit.total -
        visit.insurance -
        getPendingInsurance(visit)]

];

        amounts.forEach(([label, amount]) => {

            const row = document.createElement("div");
            row.className = "expense-label";

            const name = document.createElement("span");
            name.textContent = label;

            const value = document.createElement("strong");
            value.textContent = money(amount);

            row.append(name, value);
            section.appendChild(row);
        });

        reportContent.appendChild(section);
    }
}

document.querySelectorAll("[data-report-tab]")
    .forEach(button => {

        button.addEventListener("click", () => {
            renderReport(button.dataset.reportTab);
        });
    });

document.querySelector("#close-report")
    .addEventListener("click", () => {
        reportDialog.close();
    });

// Edit & Delete Dental Records

function editVisit(visit) {

    editingVisitId = visit.id;

    form.reset();

    document.querySelector("#visit-date").value =
        visit.date;

    document.querySelector("#visit-type").value =
        visit.type;

    document.querySelector("#clinic-name").value =
        visit.clinic || "";

    initializeToothPicker(visit);

    document.querySelector("#total-cost").value =
        visit.total;

    document.querySelector("#insurance-paid").value =
        visit.insurance;
document.querySelector("#insurance-expected").value =
    visit.expectedInsurance ?? "";

document.querySelector("#claim-status").value =
    visit.claimStatus || "closed";
    document.querySelector("#visit-notes").value =
        visit.notes || "";

    document.querySelector("#dentist-advice").value =
        visit.advice || "";

    dialog.querySelector("h2").textContent =
        "Edit dental record.";

    form.querySelector('[type="submit"]').textContent =
        "Save changes";

    initializeToothPicker();
    calculatePersonalCost();
    dialog.showModal();
}

function deleteVisit(visit) {

    const confirmed = window.confirm(
        `Delete this ${visit.type.toLowerCase()} record?\n\n` +
        "This will also remove its associated expenses. " +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    const updatedVisits = visits.filter(
        item => item.id !== visit.id
    );

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(updatedVisits)
        );

    } catch (error) {

        alert(
            "The record could not be deleted from local storage. " +
            "Please try again."
        );

        return;
    }

    visits = updatedVisits;

    selectedVisit = null;

    reportDialog.close();

    renderPage();
}

document.querySelector("#edit-record")
    .addEventListener("click", () => {

        if (selectedVisit) {
            editVisit(selectedVisit);
        }

    });

document.querySelector("#delete-record")
    .addEventListener("click", () => {

        if (selectedVisit) {
            deleteVisit(selectedVisit);
        }

    });

dialog.addEventListener("close", () => {

    editingVisitId = null;

});

// Interactive Tooth Map — FDI numbering

const upperTeeth = [
    18, 17, 16, 15, 14, 13, 12, 11,
    21, 22, 23, 24, 25, 26, 27, 28
];

const lowerTeeth = [
    48, 47, 46, 45, 44, 43, 42, 41,
    31, 32, 33, 34, 35, 36, 37, 38
];

const toothNames = {
    1: "Central incisor",
    2: "Lateral incisor",
    3: "Canine",
    4: "First premolar",
    5: "Second premolar",
    6: "First molar",
    7: "Second molar",
    8: "Third molar"
};

const quadrants = {
    1: "Upper right",
    2: "Upper left",
    3: "Lower left",
    4: "Lower right"
};

const svgNS = "http://www.w3.org/2000/svg";

let selectedTooth = 16;

function getToothVisits(number) {

    return visits.filter(visit => {

        const recordedTeeth = String(visit.tooth || "")
            .match(/\d+/g) || [];

        return recordedTeeth.includes(String(number));

    }).sort((a, b) => b.date.localeCompare(a.date));
}

function getToothShape(number) {

    const position = number % 10;

    if (position >= 6) {
        return `
            M -11 -13
            Q -16 -6 -12 7
            Q -11 16 0 13
            Q 11 16 12 7
            Q 16 -6 11 -13
            Q 0 -17 -11 -13 Z
        `;
    }

    if (position <= 2) {
        return `
            M -8 -13
            Q -10 0 -7 11
            Q 0 16 7 11
            Q 10 0 8 -13 Z
        `;
    }

    return `
        M -9 -12
        Q -12 -2 -7 10
        Q 0 17 7 10
        Q 12 -2 9 -12
        Q 0 -16 -9 -12 Z
    `;
}

function renderToothMap() {

    const container = document.querySelector("#tooth-map");

    container.replaceChildren();

    const svg = document.createElementNS(svgNS, "svg");

    svg.setAttribute("viewBox", "0 0 440 400");
    svg.setAttribute("aria-label", "Permanent tooth map");

    [upperTeeth, lowerTeeth].forEach((teeth, row) => {

        teeth.forEach((number, index) => {

            const angle = Math.PI - index / 15 * Math.PI;

            const x = 220 + 175 * Math.cos(angle);

            const y = row === 0
                ? 175 - 125 * Math.sin(angle)
                : 225 + 125 * Math.sin(angle);

            const rotation = (index - 7.5) *
                (row === 0 ? 6 : -6);

            const group = document.createElementNS(
                svgNS, "g"
            );

            group.setAttribute(
                "transform",
                `translate(${x}, ${y}) rotate(${rotation})`
            );

            group.setAttribute("class", "tooth");
            group.setAttribute("tabindex", "0");
            group.setAttribute("role", "button");
            group.setAttribute("data-tooth", number);

            group.setAttribute(
                "aria-label",
                `Tooth ${number}, ` +
                `${quadrants[Math.floor(number / 10)]} ` +
                `${toothNames[number % 10]}`
            );

            const hasRecord =
                getToothVisits(number).length > 0;

            if (hasRecord) {
                group.classList.add("has-record");
            }

            const shape = document.createElementNS(
                svgNS, "path"
            );

            shape.setAttribute(
                "d", getToothShape(number)
            );

            const label = document.createElementNS(
                svgNS, "text"
            );

            label.setAttribute("text-anchor", "middle");
            label.setAttribute("y", "3");
            label.textContent = number;

            group.append(shape, label);

            group.addEventListener("click", () => {
                selectTooth(number);
            });

            group.addEventListener("keydown", event => {

                if (event.key === "Enter" ||
                    event.key === " ") {

                    event.preventDefault();
                    selectTooth(number);
                }

            });

            svg.appendChild(group);
        });
    });

    container.appendChild(svg);

    selectTooth(selectedTooth);
}

function selectTooth(number) {

    selectedTooth = number;

    document.querySelectorAll("#tooth-map .tooth")
        .forEach(element => {

            const active =
                Number(element.dataset.tooth) === number;

            element.classList.toggle("selected", active);

            element.setAttribute(
                "aria-pressed", String(active)
            );

        });

    const information =
        document.querySelector("#tooth-information");

    information.replaceChildren();

    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "SELECTED TOOTH";

    const heading = document.createElement("p");
    heading.className = "tooth-number";
    heading.textContent = number;

    const name = document.createElement("p");
    name.className = "tooth-name";

    name.textContent =
        `${quadrants[Math.floor(number / 10)]} ` +
        `${toothNames[number % 10].toLowerCase()}`;

    information.append(eyebrow, heading, name);

    const history = getToothVisits(number);

    if (history.length === 0) {

        const empty = document.createElement("p");
        empty.className = "tooth-empty";

        empty.textContent =
            "No treatment history recorded for this tooth.";

        information.appendChild(empty);

        return;
    }

    history.forEach(visit => {

        const entry = document.createElement("article");
        entry.className = "tooth-history-entry";

        const date = document.createElement("p");
        date.className = "eyebrow";

        date.textContent = formatDate(visit.date, {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).toUpperCase();

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = `${visit.type} ↗`;

        button.addEventListener("click", () => {
            openReport(visit);
        });

        const cost = document.createElement("p");

        cost.textContent =
            `Visit out-of-pocket: ` +
            money(visit.total - visit.insurance);

        entry.append(date, button, cost);

        information.appendChild(entry);
    });
}

renderToothMap();

// Visual Tooth Selection

const pickerSelection = new Set();

const allToothNumbers = [
    ...upperTeeth,
    ...lowerTeeth
];

function initializeToothPicker(visit = null) {

    pickerSelection.clear();

    if (visit) {

        const numbers = String(visit.tooth || "")
            .match(/\d+/g) || [];

        numbers.forEach(number => {

            if (allToothNumbers.includes(Number(number))) {
                pickerSelection.add(Number(number));
            }

        });
    }

    let area = visit?.area ||
        (pickerSelection.size > 0
            ? "specific"
            : "unknown");

    if (!["specific", "whole", "unknown"].includes(area)) {
        area = "unknown";
    }

    document.querySelector(
        `input[name="treatment-area"][value="${area}"]`
    ).checked = true;

    renderToothPicker();
    updateTreatmentArea();
}

function renderToothPicker() {

    const container =
        document.querySelector("#tooth-picker");

    container.replaceChildren();

    const svg = document.createElementNS(svgNS, "svg");

    svg.setAttribute("viewBox", "0 0 440 400");
    svg.setAttribute("aria-label", "Select treated teeth");

    [upperTeeth, lowerTeeth].forEach((teeth, row) => {

        teeth.forEach((number, index) => {

            const angle =
                Math.PI - index / 15 * Math.PI;

            const x =
                220 + 175 * Math.cos(angle);

            const y = row === 0
                ? 175 - 125 * Math.sin(angle)
                : 225 + 125 * Math.sin(angle);

            const group = document.createElementNS(
                svgNS, "g"
            );

            group.setAttribute(
                "transform",
                `translate(${x}, ${y})`
            );

            group.setAttribute("class", "tooth");
            group.setAttribute("role", "button");
            group.setAttribute("tabindex", "0");
            group.setAttribute("data-picker-tooth", number);

            group.setAttribute(
                "aria-label",
                `Tooth ${number}, ` +
                `${quadrants[Math.floor(number / 10)]} ` +
                `${toothNames[number % 10]}`
            );

            const shape = document.createElementNS(
                svgNS, "path"
            );

            shape.setAttribute(
                "d", getToothShape(number)
            );

            const label = document.createElementNS(
                svgNS, "text"
            );

            label.setAttribute("text-anchor", "middle");
            label.setAttribute("y", "3");
            label.textContent = number;

            group.append(shape, label);

            group.addEventListener("click", () => {
                togglePickerTooth(number);
            });

            group.addEventListener("keydown", event => {

                if (event.key === "Enter" ||
                    event.key === " ") {

                    event.preventDefault();
                    togglePickerTooth(number);
                }

            });

            svg.appendChild(group);

        });

    });

    container.appendChild(svg);

    updatePickerSelection();
}

function togglePickerTooth(number) {

    if (pickerSelection.has(number)) {

        pickerSelection.delete(number);

    } else {

        pickerSelection.add(number);

    }

    updatePickerSelection();
}

function updatePickerSelection() {

    document.querySelectorAll("[data-picker-tooth]")
        .forEach(element => {

            const active = pickerSelection.has(
                Number(element.dataset.pickerTooth)
            );

            element.classList.toggle("selected", active);

            element.setAttribute(
                "aria-pressed", String(active)
            );

        });

    const numbers = [...pickerSelection]
        .sort((a, b) => a - b);

    const area = document.querySelector(
        'input[name="treatment-area"]:checked'
    ).value;

    document.querySelector("#tooth-number").value =
        area === "specific"
            ? numbers.join(", ")
            : "";

    document.querySelector(
        "#selected-teeth-summary"
    ).textContent = numbers.length > 0

        ? `${numbers.length} ${
            numbers.length === 1 ? "tooth" : "teeth"
        } selected: ${numbers.join(", ")}`

        : "No teeth selected";
}

function updateTreatmentArea() {

    const area = document.querySelector(
        'input[name="treatment-area"]:checked'
    ).value;

    document.querySelector(
        "#tooth-picker-panel"
    ).hidden = area !== "specific";

    const hints = {

        specific:
            "Select one or more treated teeth.",

        whole:
            "This visit will be recorded as whole-mouth care.",

        unknown:
            "That's okay. You can update this information later."

    };

    document.querySelector("#area-hint").textContent =
        hints[area];

    updatePickerSelection();
}

document.querySelectorAll(
    'input[name="treatment-area"]'
).forEach(input => {

    input.addEventListener(
        "change",
        updateTreatmentArea
    );

});

document.querySelector("#clear-teeth")
    .addEventListener("click", () => {

        pickerSelection.clear();
        updatePickerSelection();

    });
function describeTreatmentArea(visit) {

    if (visit.area === "whole") {
        return "Whole-mouth care";
    }

    if (visit.tooth) {
        return `Teeth: ${visit.tooth}`;
    }

    return "Treatment location not recorded";
}

// Insurance Plan Management

function renderInsurancePlan() {

    const planVisits = visits.filter(visit =>
        visit.date >= insurancePlan.start &&
        visit.date <= insurancePlan.end
    );

    const used = planVisits.reduce(
        (sum, visit) => sum + visit.insurance,
        0
    );

    const remaining = Math.max(
        0,
        insurancePlan.allowance - used
    );

    const percent = insurancePlan.allowance > 0
        ? Math.min(
            100,
            used / insurancePlan.allowance * 100
        )
        : 0;

    document.querySelector("#plan-name")
        .textContent = insurancePlan.name;

    document.querySelector("#plan-period")
        .textContent =
            `${insurancePlan.start} — ${insurancePlan.end}`;

    document.querySelector("#insurance-remaining")
        .textContent = money(remaining);

    document.querySelector("#coverage-used")
        .style.width = `${percent}%`;

    document.querySelector("#coverage-used-label")
        .textContent = `${money(used)} reimbursed`;

    document.querySelector("#coverage-limit-label")
        .textContent =
            `${money(insurancePlan.allowance)} allowance`;
}

const insuranceDialog =
    document.querySelector("#insurance-dialog");

const insuranceForm =
    document.querySelector("#insurance-form");

document.querySelector("#edit-insurance")
    .addEventListener("click", () => {

        document.querySelector("#insurance-name")
            .value = insurancePlan.name;

        document.querySelector("#insurance-limit")
            .value = insurancePlan.allowance;

        document.querySelector("#insurance-start")
            .value = insurancePlan.start;

        document.querySelector("#insurance-end")
            .value = insurancePlan.end;

        insuranceDialog.showModal();

    });

document.querySelector("#close-insurance")
    .addEventListener("click", () => {

        insuranceDialog.close();

    });

insuranceForm.addEventListener("submit", event => {

    event.preventDefault();

    const start = document.querySelector(
        "#insurance-start"
    ).value;

    const end = document.querySelector(
        "#insurance-end"
    ).value;

    const allowance = Number(
        document.querySelector("#insurance-limit").value
    );

    if (end < start) {

        alert(
            "Coverage end date must be after " +
            "or equal to the start date."
        );

        return;
    }

    if (!Number.isFinite(allowance) || allowance < 0) {
        return;
    }

    const updatedPlan = {

        name: document.querySelector("#insurance-name")
            .value.trim() || "My insurance plan",

        allowance: allowance,
        start: start,
        end: end

    };

    try {

        localStorage.setItem(
            PLAN_STORAGE_KEY,
            JSON.stringify(updatedPlan)
        );

    } catch (error) {

        alert("Insurance settings could not be saved.");

        return;
    }

    insurancePlan = updatedPlan;

    renderPage();

    insuranceDialog.close();

});

renderInsurancePlan();

// Claim & Reimbursement Tracking

function getExpectedInsurance() {

    const input = document.querySelector(
        "#insurance-expected"
    );

    return input.value === ""
        ? null
        : Number(input.value);
}

function getPendingInsurance(visit) {

    const status = visit.claimStatus || "closed";

    if (status === "closed" ||
        status === "not-applicable") {
        return 0;
    }

    if (visit.expectedInsurance == null) {
        return 0;
    }

    return Math.max(
        0,
        visit.expectedInsurance - visit.insurance
    );
}

function getClaimLabel(visit) {

    const status = visit.claimStatus || "closed";

    if (status === "not-applicable") {
        return "No insurance claim";
    }

    if (status === "closed") {
        return "Finalized";
    }

    if (status === "not-submitted") {
        return "Not submitted";
    }

    if (visit.insurance > 0) {
        return "Partially reimbursed / Open";
    }

    return "Processing";
}

function validateClaim() {

    const expectedInput = document.querySelector(
        "#insurance-expected"
    );

    const expected = getExpectedInsurance();

    const total = Number(totalInput.value);
    const received = Number(insuranceInput.value);

    let message = "";

    if (expected !== null &&
        (expected < received || expected > total)) {

        message =
            "Expected reimbursement must be between " +
            "the received amount and total cost.";
    }

    expectedInput.setCustomValidity(message);

    return message === "";
}

function updateClaimEstimate() {

    const total = Number(totalInput.value);
    const received = Number(insuranceInput.value);

    const temporaryVisit = {

        insurance: received,

        expectedInsurance: getExpectedInsurance(),

        claimStatus: document.querySelector(
            "#claim-status"
        ).value

    };

    const pending = getPendingInsurance(
        temporaryVisit
    );

    const valid = validateClaim();

    document.querySelector("#pending-cost")
        .textContent = valid
            ? money(pending)
            : "—";

    document.querySelector("#estimated-personal-cost")
        .textContent = valid
            ? money(Math.max(0, total - received - pending))
            : "—";
}

function renderClaims() {

    const list = document.querySelector("#claims-list");

    list.replaceChildren();

    const openClaims = visits.filter(visit =>

        visit.claimStatus === "submitted" ||
        visit.claimStatus === "not-submitted"

    ).sort((a, b) => b.date.localeCompare(a.date));

    const totalPending = openClaims.reduce(
        (sum, visit) =>
            sum + getPendingInsurance(visit),
        0
    );

    document.querySelector("#total-pending")
        .textContent = money(totalPending);

    document.querySelector("#open-claims")
        .textContent = openClaims.length;

    if (openClaims.length === 0) {

        const empty = document.createElement("p");

        empty.className = "claim-empty";

        empty.textContent =
            "No open insurance claims.";

        list.appendChild(empty);

        return;
    }

    openClaims.forEach(visit => {

        const row = document.createElement("article");
        row.className = "claim-row";

        const detail = document.createElement("div");

        const status = document.createElement("p");
        status.className = "claim-status";
        status.textContent = getClaimLabel(visit);

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = `${visit.type} ↗`;

        button.addEventListener("click", () => {
            openReport(visit);
        });

        const date = document.createElement("p");

        date.textContent = formatDate(visit.date, {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

        detail.append(status, button, date);

        const amount = document.createElement("div");
        amount.className = "claim-pending";

        amount.textContent =
            visit.expectedInsurance == null
                ? "Unknown"
                : money(getPendingInsurance(visit));

        row.append(detail, amount);
        list.appendChild(row);

    });
}

[
    "#total-cost",
    "#insurance-paid",
    "#insurance-expected",
    "#claim-status"

].forEach(selector => {

    const element = document.querySelector(selector);

    element.addEventListener(
        "input",
        updateClaimEstimate
    );

    element.addEventListener(
        "change",
        updateClaimEstimate
    );

});

renderClaims();

// Data Ownership & Portability

function showDataMessage(message) {

    document.querySelector("#data-message")
        .textContent = message;

}

function downloadFile(content, filename, type) {

    const blob = new Blob([content], {
        type: type
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

function exportDate() {

    return new Date().toISOString().slice(0, 10);

}

// Export complete backup

function exportBackup() {

    const backup = {

        application: "Dentin",
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        visits: visits,
        insurancePlan: insurancePlan

    };

    downloadFile(

        JSON.stringify(backup, null, 2),

        `dentin-backup-${exportDate()}.json`,

        "application/json"

    );

    showDataMessage("Backup export requested.");

}

// Export dental expenses

function csvCell(value) {

    let text = String(value ?? "");

    // Prevent spreadsheet formula injection
    if (/^[\s]*[=+\-@]/.test(text) ||
        /^[\t\r\n]/.test(text)) {

        text = "'" + text;

    }

    return `"${text.replace(/"/g, '""')}"`;
}

function exportExpenses() {

    const rows = [

        [
            "Date",
            "Treatment",
            "Clinic",
            "Total cost (CAD)",
            "Reimbursement received (CAD)",
            "Current net cost (CAD)",
            "Expected reimbursement remaining (CAD)",
            "Claim status"
        ]

    ];

    visits.forEach(visit => {

        rows.push([

            visit.date,
            visit.type,
            visit.clinic,

            visit.total.toFixed(2),

            visit.insurance.toFixed(2),

            (visit.total - visit.insurance)
                .toFixed(2),

            visit.expectedInsurance == null &&
            ["submitted", "not-submitted"]
                .includes(visit.claimStatus)
                ? ""
                : getPendingInsurance(visit).toFixed(2),

            getClaimLabel(visit)

        ]);

    });

    const csv = rows.map(row =>
        row.map(csvCell).join(",")
    ).join("\r\n");

    downloadFile(

        "\uFEFF" + csv,

        `dentin-expenses-${exportDate()}.csv`,

        "text/csv;charset=utf-8"

    );

    showDataMessage("Expense export requested.");

}

// Validate imported backup

function validDate(value) {

    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {

        return false;
    }

    const date = new Date(value + "T00:00:00Z");

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

function validAmount(value) {

    return typeof value === "number" &&
        Number.isFinite(value) &&
        value >= 0;
}

function validateBackup(backup) {

    if (!backup ||
        backup.application !== "Dentin" ||
        backup.schemaVersion !== 1 ||
        !Array.isArray(backup.visits)) {

        return false;
    }

    const ids = new Set();

    const validVisits = backup.visits.every(visit => {

        if (!visit ||
            typeof visit.id !== "string" ||
            ids.has(visit.id)) {

            return false;
        }

        ids.add(visit.id);

        const textFields = [
            "clinic", "tooth", "notes", "advice"
        ];

        return validDate(visit.date) &&
            typeof visit.type === "string" &&
            textFields.every(field =>
                visit[field] == null ||
                typeof visit[field] === "string"
            ) &&
            validAmount(visit.total) &&
            validAmount(visit.insurance) &&
            visit.insurance <= visit.total &&
            (
                visit.expectedInsurance == null ||
                (
                    validAmount(visit.expectedInsurance) &&
                    visit.expectedInsurance >= visit.insurance &&
                    visit.expectedInsurance <= visit.total
                )
            ) &&
            (
                visit.area == null ||
                ["specific", "whole", "unknown"]
                    .includes(visit.area)
            ) &&
            (
                visit.claimStatus == null ||
                [
                    "submitted",
                    "not-submitted",
                    "closed",
                    "not-applicable"
                ].includes(visit.claimStatus)
            );

    });

    const plan = backup.insurancePlan;

    const validPlan = plan &&
        typeof plan.name === "string" &&
        validAmount(plan.allowance) &&
        validDate(plan.start) &&
        validDate(plan.end) &&
        plan.start <= plan.end;

    return Boolean(validVisits && validPlan);

}

// Save both datasets with rollback on failure

function replaceStoredData(newVisits, newPlan) {

    const oldVisits = localStorage.getItem(STORAGE_KEY);

    const oldPlan = localStorage.getItem(
        PLAN_STORAGE_KEY
    );

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(newVisits)
        );

        localStorage.setItem(
            PLAN_STORAGE_KEY,
            JSON.stringify(newPlan)
        );

    } catch (error) {

        if (oldVisits === null) {
            localStorage.removeItem(STORAGE_KEY);
        } else {
            localStorage.setItem(STORAGE_KEY, oldVisits);
        }

        if (oldPlan === null) {
            localStorage.removeItem(PLAN_STORAGE_KEY);
        } else {
            localStorage.setItem(
                PLAN_STORAGE_KEY, oldPlan
            );
        }

        throw error;
    }

    visits = newVisits;
    insurancePlan = newPlan;

    renderPage();

}

// Restore backup

async function restoreBackup(file) {

    try {

        if (file.size > 5 * 1024 * 1024) {

            showDataMessage("Backup file is too large.");
            return;

        }

        const content = await file.text();

        const backup = JSON.parse(content);

        if (!validateBackup(backup)) {

            showDataMessage(
                "Invalid or unsupported Dentin backup."
            );

            return;
        }

        const confirmed = window.confirm(

            `Restore ${backup.visits.length} dental records?\n\n` +

            "This will replace your current records " +
            "and insurance settings. Export a backup " +
            "first if you want to keep them."

        );

        if (!confirmed) {
            return;
        }

        replaceStoredData(
            backup.visits,
            backup.insurancePlan
        );

        showDataMessage(
            `${visits.length} dental records restored.`
        );

    } catch (error) {

        showDataMessage(
            "Restore failed. Check your current records " +
            "before trying again."
        );

    }

}

// Delete all personal records

function deleteAllData() {

    const confirmed = window.confirm(

        "Delete all dental records and insurance settings?\n\n" +

        "This cannot be undone unless you have a backup."

    );

    if (!confirmed) {
        return;
    }

    const today = new Date();
    const year = today.getFullYear();

    const emptyPlan = {

        name: "No insurance plan configured",
        allowance: 0,
        start: `${year}-01-01`,
        end: `${year}-12-31`

    };

    try {

        replaceStoredData([], emptyPlan);

        showDataMessage(
            "All dental records and insurance settings cleared."
        );

    } catch (error) {

        showDataMessage(
            "Data could not be cleared completely."
        );

    }

}

// Connect buttons

document.querySelector("#export-backup")
    .addEventListener("click", exportBackup);

document.querySelector("#export-expenses")
    .addEventListener("click", exportExpenses);

document.querySelector("#restore-backup")
    .addEventListener("click", () => {

        document.querySelector("#backup-file").click();

    });

document.querySelector("#backup-file")
    .addEventListener("change", async event => {

        const file = event.target.files[0];

        if (file) {
            await restoreBackup(file);
        }

        event.target.value = "";

    });

document.querySelector("#delete-all-data")
    .addEventListener("click", deleteAllData);
