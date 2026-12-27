export {};

function isSortedAsc(arr: number[]) {
  return arr.every((v, i, a) => !i || a[i - 1] <= v);
}

// Holds the name, admissions probability, and utility associated with a college
class College {
  name: string;
  f: number;
  t: number;

  constructor(name: string, f: number, t: number) {
    this.name = name;
    this.f = f;
    this.t = t;
  }

  // Constructor that checks variable ranges
  static safeNew(name: string, f: number, t: number) {
    console.assert(0 < f && f <= 1, `f = ${f} not in (0, 1]`);
    console.assert(t >= 0, `t = ${t} < 0`);
    return new College(name, f, t);
  }

  get ft() {
    return this.f * this.t;
  }

  // Update t to reflect the marginal utility relative to a portfolio containing
  // c. Returns a college.
  discount(c: College) {
    if (this.t < c.t) {
      return new College(this.name, this.f, this.t * (1 - c.f));
    } else {
      return new College(this.name, this.f, this.t - c.ft);
    }
  }
}

// Results of application order computation
class ApplicationSequence {
  names: string[]; // Sorted college names
  v: number[]; // Corresponding valuations

  // Used as a null comparison in sort algorithm
  static dummyCollege = new College("Dummy", 0.0, -1.0);

  constructor(names: string[], v: number[]) {
    this.names = names;
    this.v = v;
  }

  // Compute the application order, given an array of colleges. Modifies
  // colleges in place, so cannot be used repetitively.
  static from(colleges: College[]) {
    let m = colleges.length;

    let bestIdx = 0;

    for (let i = 0; i < m; i++) {
      if (colleges[i].ft >= colleges[bestIdx].ft) {
        bestIdx = i;
      }
    }

    let bestC = colleges[bestIdx];

    const sequence = new ApplicationSequence([bestC.name], [bestC.ft]);

    for (let j = 0; j < m - 1; j++) {
      console.log(colleges);

      if (j > 0) {
        sequence.names.push(bestC.name);
        sequence.v.push(sequence.v[j - 1] + bestC.ft);
      }

      let newBestIdx = -1;
      let newBestC = ApplicationSequence.dummyCollege;

      for (let i = 0; i < bestIdx; i++) {
        colleges[i] = colleges[i].discount(bestC);
        if (colleges[i].ft >= newBestC.ft) {
          newBestIdx = i;
          newBestC = colleges[i];
        }
      }

      for (let i = bestIdx; i < colleges.length - 1; i++) {
        colleges[i] = colleges[i + 1].discount(bestC);
        if (colleges[i].ft >= newBestC.ft) {
          newBestIdx = i;
          newBestC = colleges[i];
        }
      }

      bestIdx = newBestIdx;
      bestC = colleges[newBestIdx];

      colleges.pop();
    }

    sequence.names.push(bestC.name);
    sequence.v.push(sequence.v[m - 2] + bestC.ft);

    sequence.check();

    return sequence;
  }

  // Check that the results are cogent
  check() {
    console.log(this.names);
    console.log(this.v);
    console.assert(
      this.names.length == this.v.length,
      "length of output vectors don't agree!",
    );
    console.assert(isSortedAsc(this.v), "v not sorted!");
  }
}

// One instance = one row in the college input table
class CollegeInput {
  tableRow: HTMLTableRowElement;
  nameInput: HTMLInputElement;
  fInput: HTMLInputElement;
  tInput: HTMLInputElement;

  constructor(initialName: string, initialF: bigint, initialT: bigint) {
    this.tableRow = document.createElement("tr");

    const { nameInputCell, nameInput } =
      CollegeInput.makeNameInputCell(initialName);
    this.tableRow.appendChild(nameInputCell);
    this.nameInput = nameInput;
    const { fInputCell, fInput } = CollegeInput.makeFInputCell(initialF);
    this.tableRow.appendChild(fInputCell);
    this.fInput = fInput;
    const { tInputCell, tInput } = CollegeInput.makeTInputCell(initialT);
    this.tableRow.appendChild(tInputCell);
    this.tInput = tInput;
  }

  // Name entry
  static makeNameInputCell(initialName: string) {
    let nameInputCell = document.createElement("td");
    let nameInput = document.createElement("input");
    nameInput.setAttribute("type", "string");
    nameInput.setAttribute("value", initialName);
    nameInput.setAttribute("name", "name-input");
    nameInputCell.appendChild(nameInput);
    return { nameInputCell, nameInput };
  }

  // Admit probability entry
  static makeFInputCell(initialF: bigint) {
    let fInputCell = document.createElement("td");

    let fInput = document.createElement("input");
    fInput.setAttribute("type", "range");
    fInput.setAttribute("min", "1");
    fInput.setAttribute("max", "100");
    fInput.setAttribute("step", "1");
    fInput.setAttribute("value", String(initialF));
    fInput.addEventListener("input", () => {
      fInputLabel.innerText = `${fInput.value}%`;
    });
    fInput.setAttribute("name", "f-input");
    fInputCell.appendChild(fInput);

    let fInputLabel = document.createElement("label");
    fInputLabel.classList.add("numeric-label");
    fInputLabel.innerText = `${initialF}%`;
    fInputCell.appendChild(fInputLabel);
    return { fInputCell, fInput };
  }

  // Utility entry
  static makeTInputCell(initialT: bigint) {
    let tInputCell = document.createElement("td");
    let tInput = document.createElement("input");
    tInput.setAttribute("type", "range");
    tInput.setAttribute("min", "1");
    tInput.setAttribute("max", "500");
    tInput.setAttribute("step", "1");
    tInput.setAttribute("value", String(initialT));
    tInput.addEventListener("input", () => {
      tInputLabel.innerText = `${tInput.value}`;
    });
    tInput.setAttribute("name", "t-input");
    tInputCell.appendChild(tInput);
    let tInputLabel = document.createElement("label");
    tInputLabel.classList.add("numeric-label");
    tInputLabel.innerText = `${initialT}`;
    tInputCell.appendChild(tInputLabel);
    return { tInputCell, tInput };
  }

  get college() {
    const name = this.nameInput.value;
    const f = parseFloat(this.fInput.value) / 100;
    const t = parseFloat(this.tInput.value);
    return College.safeNew(name, f, t);
  }

  destroy() {
    this.tableRow.remove();
  }
}

class CollegeInputManager {
  collegeInputs: CollegeInput[];
  collegeInputTable: HTMLTableElement;
  addCollegeButton: HTMLButtonElement;
  removeCollegeButton: HTMLButtonElement;
  calculateButton: HTMLButtonElement;

  constructor() {
    this.collegeInputs = [];

    this.collegeInputTable = <HTMLTableElement>(
      document.getElementById("school-input-table-body")
    );

    this.addCollegeButton = <HTMLButtonElement>(
      document.getElementById("add-school-button")
    );
    this.addCollegeButton.addEventListener("click", () => {
      this.addCollegeInput();
    });
    this.removeCollegeButton = <HTMLButtonElement>(
      document.getElementById("remove-school-button")
    );
    this.removeCollegeButton.addEventListener("click", () => {
      this.removeCollegeInput();
    });
    this.calculateButton = <HTMLButtonElement>(
      document.getElementById("calculate-button")
    );
    this.calculateButton.addEventListener("click", () => {
      this.calculate();
    });
  }

  // When the user clicks the add college button: Add a new college row with
  // random placeholders
  addCollegeInput() {
    let initialName = RandomPhraseGenerator.randomCollegeName();
    let initialF = BigInt(Math.ceil(100 * Math.sqrt(Math.random())));
    let initialT = 3n * initialF + BigInt(Math.ceil(200 * Math.random()));

    const collegeInput = new CollegeInput(initialName, initialF, initialT);
    this.collegeInputTable.appendChild(collegeInput.tableRow);
    this.collegeInputs.push(collegeInput);
    this.removeCollegeButton.disabled = false;
    this.calculateButton.disabled = false;
  }

  // When the user clicks the remove college button: Delete the last college row
  removeCollegeInput() {
    if (this.collegeInputs.length > 0) {
      this.collegeInputs.pop()?.destroy();
    }

    if (this.collegeInputs.length == 0) {
      this.removeCollegeButton.disabled = true;
      this.calculateButton.disabled = true;
    }
  }
  // When the user clicks the calculate button: Pass the input colleges to the
  // solver and output results in results area
  calculate() {
    let resultsHeaderRow = <HTMLElement>(
      document.getElementById("results-header-row")
    );
    let resultsList = <HTMLElement>document.getElementById("results-list");
    resultsList.innerText = "";
    resultsList.appendChild(resultsHeaderRow);

    const colleges = this.collegeInputs.map(
      (collegeInput) => collegeInput.college,
    );
    const result = ApplicationSequence.from(colleges);

    (<HTMLElement>(
      document.getElementById("results-placeholder-text")
    )).style.setProperty("display", "none");
    (<HTMLElement>document.getElementById("results-wrapper")).style.setProperty(
      "display",
      "block",
    );

    for (let i = 0; i < this.collegeInputs.length; i++) {
      let resultX = document.createElement("label");
      resultX.setAttribute("name", "name-result");
      resultX.innerText = result.names[i];

      let resultV = document.createElement("label");
      resultV.classList.add("numeric-label");
      resultV.setAttribute("name", "v-result");
      resultV.innerText = result.v[i].toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      let resultRow = document.createElement("li");
      let resultLabelsWrapper = document.createElement("div");
      resultLabelsWrapper.appendChild(resultX);
      resultLabelsWrapper.appendChild(resultV);
      resultRow.appendChild(resultLabelsWrapper);
      resultsList.appendChild(resultRow);
    }
  }
}

class RandomPhraseGenerator {
  // For generating random colleges
  static adjectives = [
    "Absolute",
    "Basic",
    "Cowardly",
    "Dusty",
    "Eternal",
    "First",
    "Gorgeous",
    "Helluva",
    "Insincere",
    "Just",
    "Kramer",
    "Last",
    "Moldy",
    "Northernmost",
    "Overrated",
    "Practical",
    "Questionable",
    "Wicked",
    "XYZ",
    "Yesterday",
    "Zealous",
  ];

  static nouns = [
    "College",
    "University",
    "Institute of Technology",
    "Arts Institute",
    "Performance Institute",
    "School of Dentistry",
    "Conservatory",
    "Academy",
    "Police Academy",
    "Polytechnic",
    "Seminary",
    "Ashram",
    "Hermitage",
  ];

  // Generate a random college name to serve as a placeholder for user input
  static randomCollegeName() {
    let adj =
      RandomPhraseGenerator.adjectives[
        Math.floor(Math.random() * RandomPhraseGenerator.adjectives.length)
      ];
    let noun =
      RandomPhraseGenerator.nouns[
        Math.floor(Math.random() * RandomPhraseGenerator.nouns.length)
      ];
    return `${adj} ${noun}`;
  }

  static retailOutlets = [
    "at 7/11",
    "at Best Buy",
    "at Radioshack",
    "at Target",
    "at Subway",
    "at Chipotle",
    "on Steam",
    "on Craigslist",
    "at Home Depot",
    "in the greeting cards aisle",
  ];

  // Populate the retail outlet with a retail outlet
  static randomRetailOutlet() {
    return RandomPhraseGenerator.retailOutlets[
      Math.floor(Math.random() * RandomPhraseGenerator.retailOutlets.length)
    ];
  }
}

// Runs on page load
function initialize() {
  const collegeInputManager = new CollegeInputManager();

  // Populate the input area with some random colleges
  for (let _ = 0; _ < 5; _++) {
    collegeInputManager.addCollegeInput();
  }

  (<HTMLElement>document.getElementById("retail-outlet")).innerText =
    RandomPhraseGenerator.randomRetailOutlet();
}

// TODO: Attach these event handlers dynamically
const mulberry = {
  initialize,
};

(window as any).mulberry = mulberry;
