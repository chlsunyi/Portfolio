const upperTeeth = [
  18, 17, 16, 15, 14, 13, 12, 11,
  21, 22, 23, 24, 25, 26, 27, 28
];

const lowerTeeth = [
  48, 47, 46, 45, 44, 43, 42, 41,
  31, 32, 33, 34, 35, 36, 37, 38
];

/* Fictional demonstration records */

const toothRecords = {
  16: [
    {
      id: "record-001",
      treatment: "Dental filling",
      date: "2026-12-18",
      expense: 120,
      notes: "Composite restoration."
    },
    {
      id: "record-002",
      treatment: "Dental examination",
      date: "2026-10-12",
      expense: 45,
      notes: ""
    }
  ],

  24: [
    {
      id: "record-003",
      treatment: "Dental examination",
      date: "2026-10-12",
      expense: 45,
      notes: ""
    }
  ],

  36: [
    {
      id: "record-004",
      treatment: "Dental filling",
      date: "2026-09-23",
      expense: 95,
      notes: ""
    }
  ]
};
function getCareRecords(number) {
  return [...(toothRecords[number] || [])]
    .sort((a, b) => b.date.localeCompare(a.date));
}

function formatExpense(amount) {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD"
  }).format(amount);
}

function getTotalExpense(number) {
  return getCareRecords(number)
    .reduce((total, record) => {
      return total + record.expense;
    }, 0);
}

function formatCareDate(date) {
  return new Date(date + "T12:00:00")
    .toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
}

const atlasSVG = document.getElementById("anatomical-atlas");

const svgNS = "http://www.w3.org/2000/svg";

const toothShapes = {

  incisor: `
    M -9 -12
    Q 0 -15 9 -12
    L 8 7
    Q 0 13 -8 7
    Z
  `,

  canine: `
    M 0 -15
    Q 10 -9 10 1
    Q 8 13 0 14
    Q -8 13 -10 1
    Q -10 -9 0 -15
    Z
  `,

  premolar: `
    M -10 -10
    Q 0 -17 10 -10
    Q 16 0 10 10
    Q 0 16 -10 10
    Q -16 0 -10 -10
    Z
  `,

  molar: `
    M -12 -13
    Q -5 -17 0 -13
    Q 9 -17 14 -8
    Q 18 0 13 7
    Q 15 15 5 16
    Q -2 19 -7 14
    Q -17 14 -16 4
    Q -19 -6 -12 -13
    Z
  `

};

function getToothType(number) {

  const position = number % 10;

  if (position <= 2) return "incisor";
  if (position === 3) return "canine";
  if (position <= 5) return "premolar";

  return "molar";

}

function createDentalArch(numbers, isUpper) {

  numbers.forEach((number, index) => {

    const angle = Math.PI * index / 15;

    const x = 170 - 142 * Math.cos(angle);

const y = isUpper
  ? 174 - 138 * Math.sin(angle)
  : 246 + 138 * Math.sin(angle);

const scale = getToothType(number) === "molar"
  ? 0.78
  : 0.88;

    const group = document.createElementNS(svgNS, "g");

    group.setAttribute(
      "transform",
      `translate(${x}, ${y}) scale(${scale})`
    );

    group.setAttribute("class", "anatomical-tooth");

    group.setAttribute("role", "button");
    group.setAttribute("tabindex", "0");
    group.setAttribute("aria-label", `Tooth ${number}`);
    group.setAttribute("aria-pressed", "false");

    const shape = document.createElementNS(svgNS, "path");

    shape.setAttribute(
      "d",
      toothShapes[getToothType(number)]
    );

    shape.setAttribute("class", "tooth-shape");

    if (toothRecords[number]) {
      group.classList.add("has-record");
      group.setAttribute(
        "aria-label",
        `Tooth ${number}, recorded care`
      );
    }

    const label = document.createElementNS(svgNS, "text");

    label.setAttribute("text-anchor", "middle");
    label.setAttribute("dominant-baseline", "central");
    label.setAttribute("class", "tooth-number");

    label.textContent = number;

    group.appendChild(shape);

const type = getToothType(number);

if (type === "molar" || type === "premolar") {

  const groove = document.createElementNS(
    svgNS,
    "path"
  );

  groove.setAttribute(
    "d",
    type === "molar"
      ? "M -7 -7 Q 0 -2 0 0 L 7 7 M 7 -7 Q 2 -2 0 0 L -7 7"
      : "M 0 -8 Q -3 0 0 8"
  );

  groove.setAttribute("class", "tooth-groove");

  group.appendChild(groove);

}

const labelDistance = 29;

label.setAttribute(
  "x",
  labelDistance * Math.cos(angle)
);

label.setAttribute(
  "y",
  isUpper
    ? labelDistance * Math.sin(angle)
    : -labelDistance * Math.sin(angle)
);

group.appendChild(label);

    group.addEventListener("click", () => {
      showAnatomicalDetail(number, group);
    });

    group.addEventListener("keydown", (event) => {

      if (event.key === "Enter" || event.key === " ") {

        event.preventDefault();
        showAnatomicalDetail(number, group);

      }

    });

    atlasSVG.appendChild(group);

  });

}
function getToothName(number) {

  const quadrants = {
    1: "Upper right",
    2: "Upper left",
    3: "Lower left",
    4: "Lower right"
  };

  const names = {
    1: "central incisor",
    2: "lateral incisor",
    3: "canine",
    4: "first premolar",
    5: "second premolar",
    6: "first molar",
    7: "second molar",
    8: "third molar"
  };

  return `${quadrants[Math.floor(number / 10)]}
          ${names[number % 10]}`;

}
function escapeCareText(value) {

  const element = document.createElement("div");

  element.textContent = String(value ?? "");

  return element.innerHTML;

}
function showAnatomicalDetail(number, group) {

  document.querySelectorAll(".anatomical-tooth")
    .forEach((tooth) => {
      tooth.classList.remove("selected");
      tooth.setAttribute("aria-pressed", "false");
    });

  group.classList.add("selected");
  group.setAttribute("aria-pressed", "true");

  const detail = document.getElementById(
    "anatomical-detail"
  );

  const records = getCareRecords(number);
  const totalExpense = getTotalExpense(number);

  detail.classList.add("sheet-open");

  detail.innerHTML = `

    <span class="detail-handle"></span>

    <button class="sheet-close"
            type="button"
            aria-label="Close tooth profile">
      ×
    </button>

    <div class="profile-heading">

      <span class="profile-number">${number}</span>

      <div>
        <span class="detail-index">TOOTH PROFILE</span>
        <h2>${getToothName(number)}</h2>
      </div>

    </div>

    <div class="profile-metrics">

      <div>
        <small>Care records</small>
        <strong>${records.length}</strong>
      </div>

      <div>
        <small>Recorded expenses</small>
        <strong>
          ${records.length
            ? formatExpense(totalExpense)
            : "—"}
        </strong>
      </div>

    </div>

    <h3 class="profile-section-title">
      Care history
    </h3>

    ${
      records.length
        ? `
          <div class="profile-timeline">

            ${records.map(record => `

              <div class="timeline-event">

                <small>
                  ${formatCareDate(record.date)}
                </small>

                <strong>${escapeCareText(record.treatment)}</strong>

                <p>
                  ${formatExpense(record.expense)}
                </p>

                ${record.notes
                  ? `<p class="timeline-note">
                       ${escapeCareText(record.notes)}
                     </p>`
                  : ""}

              </div>

            `).join("")}

          </div>
        `
        : `
          <div class="profile-empty">

            <p>No care records yet.</p>

            <small>
              Missing records do not indicate
              clinical health status.
            </small>

          </div>
        `
    }

    <h3 class="profile-section-title">
      Documents
    </h3>

    <div class="profile-empty">
      <p>No documents attached.</p>
    </div>

    <button class="profile-add"
            type="button"
            disabled>
      + Add care record
    </button>

  `;

  detail.querySelector(".sheet-close")
    .addEventListener("click", () => {

      detail.classList.remove("sheet-open");

      group.classList.remove("selected");
      group.setAttribute("aria-pressed", "false");

      group.focus();

    });

  detail.querySelector(".sheet-close").focus();

}

if (atlasSVG) {

  createDentalArch(upperTeeth, true);
  createDentalArch(lowerTeeth, false);

}