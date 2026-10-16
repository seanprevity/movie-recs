import type { Sql } from "postgres";
import { filterOptionSchema, type Filters } from "./filters.schemas.js";
import { z } from "zod";

export function createFilterRepository(sql: Sql) {
  return {
    async findOptions(): Promise<Filters> {
      const genresQuery = sql`
                           SELECT tag_counts.name AS value, 
                                  tag_counts.name AS label, 
                                  tag_counts.film_count AS count
                             FROM tag_counts
                            WHERE tag_counts.kind = 'genre'
                            ORDER BY tag_counts.film_count DESC`;
      const decadesQuery = sql`
                            SELECT movies.decade::text AS value,
                                   movies.decade || 's' AS label, 
                                   count(*)::int AS count
                              FROM movies 
                             WHERE NOT movies.is_hidden
                               AND movies.decade IS NOT NULL
                             GROUP BY movies.decade
                             ORDER BY decade ASC`;
      const languagesQuery = sql`
                              SELECT languages.iso_639_1 AS value,  
                                     languages.english_name AS label,
                                     count(*)::int AS count
                                FROM languages
                                JOIN movies ON movies.original_language = languages.iso_639_1
                               WHERE NOT movies.is_hidden
                               GROUP BY languages.iso_639_1, languages.english_name
                               ORDER BY count DESC`;
      const countriesQuery = sql`
                              SELECT countries.iso_3166_1 AS value, 
                                     countries.english_name AS label, 
                                     count(*)::int AS count
                                FROM countries
                                JOIN movie_countries ON movie_countries.country_id = countries.iso_3166_1
                                JOIN movies ON movies.id = movie_countries.movie_id
                               WHERE NOT movies.is_hidden
                               GROUP BY countries.iso_3166_1, countries.english_name
                               ORDER BY count DESC`;

      const [genres, decades, languages, countries] = await Promise.all([
        genresQuery,
        decadesQuery,
        languagesQuery,
        countriesQuery,
      ]);

      return {
        genres: z.array(filterOptionSchema).parse(genres),
        decades: z.array(filterOptionSchema).parse(decades),
        languages: z.array(filterOptionSchema).parse(languages),
        countries: z.array(filterOptionSchema).parse(countries),
      };
    },
  };
}

export type FilterRepository = ReturnType<typeof createFilterRepository>;
