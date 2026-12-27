// Holds the name, admissions probability, and utility associated with a
// college. Convention: "probability" is between 0 and 1, "percentage" is an
// integer probability between 0 and 100.
class College {
  name: string;
  probability: number;
  utility: number;

  constructor(name: string, probability: number, utility: number) {
    this.name = name;
    this.probability = probability;
    this.utility = utility;
  }

  // Constructor that checks variable ranges
  static safeNew(name: string, probability: number, utility: number) {
    console.assert(
      0 < probability && probability <= 1,
      `probability = ${probability} not in (0, 1]`,
    );
    console.assert(utility >= 0, `utility = ${utility} < 0`);
    return new College(name, probability, utility);
  }

  get expectedUtility() {
    return this.probability * this.utility;
  }

  // Update t to reflect the marginal utility relative to a portfolio containing
  // c. Returns a college.
  discount(c: College) {
    if (this.utility < c.utility) {
      return new College(
        this.name,
        this.probability,
        this.utility * (1 - c.probability),
      );
    } else {
      return new College(
        this.name,
        this.probability,
        this.utility - c.expectedUtility,
      );
    }
  }
}

// Results of application order computation
class ApplicationSequence {
  // Sorted college names
  names: string[];

  // Corresponding valuations. Unlike expected utility, valuation is relative to
  // the portfolio as a whole: valuations[i] gives the expected utility when
  // applying to colleges ranked 0 through i.
  valuations: number[];

  // Used as a null comparison in sort algorithm
  static dummyCollege = new College("Dummy", 0.0, -1.0);

  constructor(names: string[], valuations: number[]) {
    this.names = names;
    this.valuations = valuations;
  }

  // Compute the application order, given an array of colleges. Modifies
  // colleges in place, so cannot be used repetitively.
  static from(colleges: College[]) {
    let n = colleges.length;

    let bestIdx = 0;

    for (let i = 0; i < n; i++) {
      if (colleges[i].expectedUtility >= colleges[bestIdx].expectedUtility) {
        bestIdx = i;
      }
    }

    let bestCollege = colleges[bestIdx];

    const sequence = new ApplicationSequence([], []);

    for (let j = 0; j < n; j++) {
      console.log(colleges);

      sequence.names.push(bestCollege.name);
      const previousV = j > 0 ? sequence.valuations[j - 1] : 0.0;
      sequence.valuations.push(previousV + bestCollege.expectedUtility);
      if (j == n - 1) break;

      let newBestIdx = -1;
      let newBestCollege = ApplicationSequence.dummyCollege;

      for (let i = 0; i < bestIdx; i++) {
        colleges[i] = colleges[i].discount(bestCollege);
        if (colleges[i].expectedUtility >= newBestCollege.expectedUtility) {
          newBestIdx = i;
          newBestCollege = colleges[i];
        }
      }

      for (let i = bestIdx; i < colleges.length - 1; i++) {
        colleges[i] = colleges[i + 1].discount(bestCollege);
        if (colleges[i].expectedUtility >= newBestCollege.expectedUtility) {
          newBestIdx = i;
          newBestCollege = colleges[i];
        }
      }

      bestIdx = newBestIdx;
      bestCollege = colleges[newBestIdx];

      colleges.pop();
    }

    sequence.check();

    return sequence;
  }

  // Check that the results are cogent
  check() {
    console.log(this.names);
    console.log(this.valuations);
    console.assert(
      this.names.length == this.valuations.length,
      "length of output vectors don't agree!",
    );
    console.assert(
      ApplicationSequence.isSortedAsc(this.valuations),
      "valuations not sorted!",
    );
  }

  // Check if array is sorted
  static isSortedAsc(arr: number[]) {
    return arr.every((value, index, arr) => !index || arr[index - 1] <= value);
  }
}

// One instance = one row in the college input table
class CollegeInput {
  tableRow: HTMLTableRowElement;
  nameInput: HTMLInputElement;
  percentageInput: HTMLInputElement;
  utilityInput: HTMLInputElement;

  constructor(
    initialName: string,
    initialProbability: bigint,
    initialUtility: bigint,
  ) {
    this.tableRow = document.createElement("tr");

    const { nameInputCell, nameInput } =
      CollegeInput.makeNameInputCell(initialName);
    this.tableRow.appendChild(nameInputCell);
    this.nameInput = nameInput;

    const {
      percentageInputCell: percentageInputCell,
      percentageInput: probabilityInput,
    } = CollegeInput.makePercentageInputCell(initialProbability);
    this.tableRow.appendChild(percentageInputCell);
    this.percentageInput = probabilityInput;

    const { utilityInputCell, utilityInput } =
      CollegeInput.makeUtilityInputCell(initialUtility);
    this.tableRow.appendChild(utilityInputCell);
    this.utilityInput = utilityInput;
  }

  // Name entry
  static makeNameInputCell(initialName: string) {
    let cell = document.createElement("td");
    let input = document.createElement("input");
    input.setAttribute("type", "string");
    input.setAttribute("value", initialName);
    input.setAttribute("name", "name-input");
    cell.appendChild(input);
    return { nameInputCell: cell, nameInput: input };
  }

  // Admit probability entry
  static makePercentageInputCell(initialPercentage: bigint) {
    let cell = document.createElement("td");

    let input = document.createElement("input");
    input.setAttribute("type", "range");
    input.setAttribute("min", "1");
    input.setAttribute("max", "100");
    input.setAttribute("step", "1");
    input.setAttribute("value", String(initialPercentage));
    input.addEventListener("input", () => {
      label.innerText = `${input.value}%`;
    });
    input.setAttribute("name", "percentage-input");
    cell.appendChild(input);

    let label = document.createElement("label");
    label.classList.add("numeric-label");
    label.innerText = `${initialPercentage}%`;
    cell.appendChild(label);
    return { percentageInputCell: cell, percentageInput: input };
  }

  // Utility entry
  static makeUtilityInputCell(initialUtility: bigint) {
    let cell = document.createElement("td");

    let input = document.createElement("input");
    input.setAttribute("type", "range");
    input.setAttribute("min", "1");
    input.setAttribute("max", "500");
    input.setAttribute("step", "1");
    input.setAttribute("value", String(initialUtility));
    input.addEventListener("input", () => {
      label.innerText = `${input.value}`;
    });
    input.setAttribute("name", "utility-input");
    cell.appendChild(input);

    let label = document.createElement("label");
    label.classList.add("numeric-label");
    label.innerText = `${initialUtility}`;
    cell.appendChild(label);
    return { utilityInputCell: cell, utilityInput: input };
  }

  get college() {
    const name = this.nameInput.value;
    const probability = parseFloat(this.percentageInput.value) / 100;
    const utility = parseFloat(this.utilityInput.value);
    return College.safeNew(name, probability, utility);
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
      document.getElementById("college-input-table-body")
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
    let initialPercentage = BigInt(Math.ceil(100 * Math.sqrt(Math.random())));
    let initialUtility =
      3n * initialPercentage + BigInt(Math.ceil(200 * Math.random()));

    const collegeInput = new CollegeInput(
      initialName,
      initialPercentage,
      initialUtility,
    );
    this.collegeInputTable.appendChild(collegeInput.tableRow);
    this.collegeInputs.push(collegeInput);
    this.removeCollegeButton.disabled = false;
    this.calculateButton.disabled = false;
  }

  // When the user clicks the remove college button: Delete the last college row
  removeCollegeInput() {
    this.collegeInputs.pop()?.destroy();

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
      let nameLabel = document.createElement("label");
      nameLabel.setAttribute("name", "name-result");
      nameLabel.innerText = result.names[i];

      let valuationLabel = document.createElement("label");
      valuationLabel.classList.add("numeric-label");
      valuationLabel.setAttribute("name", "v-result");
      valuationLabel.innerText = result.valuations[i].toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      let resultRow = document.createElement("li");
      let resultLabelsWrapper = document.createElement("div");
      resultLabelsWrapper.appendChild(nameLabel);
      resultLabelsWrapper.appendChild(valuationLabel);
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

initialize();
