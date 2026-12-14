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
  ['Li1+xAlxTi2-x(PO4)3 electrolyte', 'Li<sub>1+x</sub>Al<sub>x</sub>Ti<sub>2-x</sub>(PO<sub>4</sub>)<sub>3</sub> electrolyte'],
  // v2.2.1: formulas split by spaces when a database's subscript markup was dropped on import
  ['Layered Li x Mn 1- y Co y O 2 Intercalation Electrodes', 'Layered Li<sub>x</sub>Mn<sub>1-y</sub>Co<sub>y</sub>O<sub>2</sub> Intercalation Electrodes'],
  ['Na 3 V 2 (PO 4 ) 3 cathodes', 'Na<sub>3</sub>V<sub>2</sub>(PO<sub>4</sub>)<sub>3</sub> cathodes'],
  ['LiNi 0.8 Co 0.1 Mn 0.1 O 2 cathode', 'LiNi<sub>0.8</sub>Co<sub>0.1</sub>Mn<sub>0.1</sub>O<sub>2</sub> cathode'],
  ['Recovery of Li 2 CO 3 from spent LiFePO 4: a review', 'Recovery of Li<sub>2</sub>CO<sub>3</sub> from spent LiFePO<sub>4</sub>: a review'],
  ['Li 1.2 [Mn 0.56 Ni 0.16 Co 0.08 ]O 2', 'Li<sub>1.2</sub>[Mn<sub>0.56</sub>Ni<sub>0.16</sub>Co<sub>0.08</sub>]O<sub>2</sub>'],
  ['Li 2 S-based cathodes and Li 2 O 2', 'Li<sub>2</sub>S-based cathodes and Li<sub>2</sub>O<sub>2</sub>'],
  ['CO 2 reduction and H 2 evolution', 'CO<sub>2</sub> reduction and H<sub>2</sub> evolution'],
  ['Co 3 O 4, Mn 2 O 3 and NiO', 'Co<sub>3</sub>O<sub>4</sub>, Mn<sub>2</sub>O<sub>3</sub> and NiO'],
  ['Li 1+x Al x Ti 2-x (PO 4 ) 3', 'Li<sub>1+x</sub>Al<sub>x</sub>Ti<sub>2-x</sub>(PO<sub>4</sub>)<sub>3</sub>'],
  ['退役LiFePO4正极与 Li 2 CO 3 回收', '退役LiFePO<sub>4</sub>正极与 Li<sub>2</sub>CO<sub>3</sub> 回收'],
  ['Spent LiMn x Fe 1‐ x PO 4 and Li 1‐x CoO 2', 'Spent LiMn<sub>x</sub>Fe<sub>1‐x</sub>PO<sub>4</sub> and Li<sub>1‐x</sub>CoO<sub>2</sub>'],
  ['Mixed Spent LiMn 2 O 4– LiCoO 2 Batteries', 'Mixed Spent LiMn<sub>2</sub>O<sub>4</sub>– LiCoO<sub>2</sub> Batteries'],
  // must stay unchanged
  ['In 2 steps, Part B 2 and Figure S 2', 'In 2 steps, Part B 2 and Figure S 2'],
  ['Li 5 V cells at 1 C', 'Li 5 V cells at 1 C'],
  ['Fe 3+ and Fe 2+ ions', 'Fe 3+ and Fe 2+ ions'],
  ['Vitamin B 12 and NCM 811', 'Vitamin B 12 and NCM 811'],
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
