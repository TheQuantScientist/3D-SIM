import model from '../materials/research/azuma_model_database.json';
import simulation from '../materials/research/simulation_parameters.json';

export const MODEL_DATABASE = model;
export const SIMULATION_PARAMETERS = simulation;

export function getProperty(path) {
  return path.split('.').reduce((value, key) => value?.[key], MODEL_DATABASE);
}

export function getValue(path) {
  return getProperty(path)?.value ?? null;
}

export function getSource(path) {
  const property = getProperty(path);
  if (!property) return 'No sourced property';
  return `${property.source} · confidence ${Math.round(property.confidence * 100)}%`;
}

export function getVariant(trainClass, cars) {
  const key = `${trainClass}/${cars === 5 ? 0 : 1}`;
  if (trainClass === 800 || trainClass === 801) {
    const simKey = trainClass === 800
      ? (cars === 5 ? '800/0' : '800/1')
      : (cars === 5 ? '801/1' : '801/2');
    return {key: simKey, values: SIMULATION_PARAMETERS.train_variants[simKey] ?? null, confidence: 'source table'};
  }
  if (trainClass === 802) {
    const row = MODEL_DATABASE.formations.orders_table_variant_rows.value[key];
    if (!row) return {key, values: null, confidence: 'not supplied'};
    return {
      key,
      values: {
        cars: row.cars_per_train,
        tare_mass_kg: typeof row.tare_mass_t === 'number' ? row.tare_mass_t * 1000 : null,
        electric_power_kw: typeof row.electric_power_kW === 'number' ? row.electric_power_kW : null,
        diesel_power_kw: typeof row.diesel_power_kW === 'number' ? row.diesel_power_kW : null,
      },
      confidence: 'dated secondary order-table estimate',
    };
  }
  return {key, values: null, confidence: 'not supplied'};
}

export function formationFor(cars) {
  if (cars === 5) return MODEL_DATABASE.formations.five_car_formation.value;
  if (cars === 9) return MODEL_DATABASE.formations.nine_car_formation.value;
  return MODEL_DATABASE.coaches.lner_letter_sequences.value[`${cars}_coach`] ?? [];
}
