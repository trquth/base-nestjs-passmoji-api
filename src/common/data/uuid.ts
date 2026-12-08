const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Path ids are free text; Postgres refuses a non-UUID in a uuid column, so repositories check first. */
export const isUuid = (v: string) => UUID.test(v);
