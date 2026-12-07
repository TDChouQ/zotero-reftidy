// node tests/test_subscript.js
const RTSubscript = require('../addon/subscript.js');

const cases = [
  ['Spent LiFePO4 cathodes', 'Spent LiFePO<sub>4</sub> cathodes'],
  ['LiNi0.8Co0.1Mn0.1O2 cathode', 'LiNi<sub>0.8</sub>Co<sub>0.1</sub>Mn<sub>0.1</sub>O<sub>2</sub> cathode'],
  ['High-voltage LiMnxFe1-xPO4', 'High-voltage LiMn<sub>x</sub>Fe<sub>1-x</sub>PO<sub>4</sub>'],
  ['O3-Type NaNi1/3Fe1/3Mn1/3O2', 'O3-Type NaNi<sub>1/3</sub>Fe<sub>1/3</sub>Mn<sub>1/3</sub>O<sub>2</sub>'],
  ['(NH4)2SO4 roasting', '(NH<sub>4</sub>)<sub>2</sub>SO<sub>4</sub> roasting'],
  ['Na3V2(PO4)3 electrode', 'Na<sub>3</sub>V<sub>2</sub>(PO<sub>4</sub>)<sub>3</sub> electrode'],
  ['Li1.2[Mn0.56Ni0.16Co0.08]O2', 'Li<sub>1.2</sub>[Mn<sub>0.56</sub>Ni<sub>0.16</sub>Co<sub>0.08</sub>]O<sub>2</sub>'],
  ['Ti3C2Tx MXene', 'Ti<sub>3</sub>C<sub>2</sub>T<sub>x</sub> MXene'],
  ['SiOx anode', 'SiO<sub>x</sub> anode'],
  ['H2SO4-H2O2 leaching', 'H<sub>2</sub>SO<sub>4</sub>-H<sub>2</sub>O<sub>2</sub> leaching'],
  ['g-C3N4 sheets', 'g-C<sub>3</sub>N<sub>4</sub> sheets'],
  // must stay unchanged
  ['Fe2+/Fe3+ redox', 'Fe2+/Fe3+ redox'],
  ['P2-type layered oxide', 'P2-type layered oxide'],
  ['CP2K: an electronic structure package', 'CP2K: an electronic structure package'],
  ['NCM811 and CO2RR', 'NCM811 and CO2RR'],
  ['COVID-19 and 3D printing', 'COVID-19 and 3D printing'],
  ['Already LiFePO<sub>4</sub> and LiMn2O4', 'Already LiFePO<sub>4</sub> and LiMn2O4'],
];

let fail = 0;
for (const [input, expected] of cases) {
  const got = RTSubscript.convert(input).title;
  const ok = got === expected;
  if (!ok) fail++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${input}  ->  ${got}`);
}
console.log(fail ? `${fail} failed` : `all ${cases.length} passed`);
process.exit(fail ? 1 : 0);
