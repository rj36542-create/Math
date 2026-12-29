//! Embedded curriculum catalog shared with the TypeScript frontend.
//!
//! `catalog.json` is generated from `src/curriculum/index.ts` by
//! `npm run export:catalog`; it contains one entry per card.

use std::collections::{HashMap, HashSet};

use serde::{Deserialize, Serialize};

use crate::error::{EngineError, EngineResult};

const CATALOG_JSON: &str = include_str!("catalog.json");

const VALID_GAMES: [&str; 3] = ["blitz", "forge", "slicer"];

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogEntry {
    pub id: String,
    pub part: u8,
    pub game: String,
    pub topic_id: String,
}

#[derive(Debug, Clone)]
pub struct Catalog {
    entries: Vec<CatalogEntry>,
    index: HashMap<String, usize>,
}

impl Catalog {
    /// Loads the catalog embedded at compile time.
    pub fn load() -> EngineResult<Self> {
        let entries: Vec<CatalogEntry> = serde_json::from_str(CATALOG_JSON)?;
        Self::from_entries(entries)
    }

    /// Builds a validated catalog from explicit entries (used by tests).
    pub fn from_entries(entries: Vec<CatalogEntry>) -> EngineResult<Self> {
        if entries.is_empty() {
            return Err(EngineError::Catalog("catalog is empty".to_string()));
        }
        let mut index = HashMap::with_capacity(entries.len());
        let mut seen: HashSet<&str> = HashSet::with_capacity(entries.len());
        for (position, entry) in entries.iter().enumerate() {
            if entry.id.trim().is_empty() {
                return Err(EngineError::Catalog(format!(
                    "catalog entry at position {position} has an empty id"
                )));
            }
            if !seen.insert(entry.id.as_str()) {
                return Err(EngineError::Catalog(format!(
                    "duplicate catalog id: {}",
                    entry.id
                )));
            }
            if entry.part > 3 {
                return Err(EngineError::Catalog(format!(
                    "card {} has invalid part {}",
                    entry.id, entry.part
                )));
            }
            if !VALID_GAMES.contains(&entry.game.as_str()) {
                return Err(EngineError::Catalog(format!(
                    "card {} has invalid game '{}'",
                    entry.id, entry.game
                )));
            }
            if entry.topic_id.trim().is_empty() {
                return Err(EngineError::Catalog(format!(
                    "card {} has an empty topic id",
                    entry.id
                )));
            }
            index.insert(entry.id.clone(), position);
        }
        Ok(Self { entries, index })
    }

    pub fn entries(&self) -> &[CatalogEntry] {
        &self.entries
    }

    pub fn get(&self, id: &str) -> Option<&CatalogEntry> {
        self.index.get(id).and_then(|pos| self.entries.get(*pos))
    }

    pub fn contains(&self, id: &str) -> bool {
        self.index.contains_key(id)
    }

    pub fn len(&self) -> usize {
        self.entries.len()
    }

    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }

    /// Entries for one part, in catalog order.
    pub fn by_part(&self, part: u8) -> Vec<&CatalogEntry> {
        self.entries.iter().filter(|e| e.part == part).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn embedded_catalog_matches_curriculum_counts() {
        let catalog = Catalog::load().expect("embedded catalog must parse");
        assert_eq!(catalog.len(), 663);
        let counts: Vec<usize> = (0..=3).map(|p| catalog.by_part(p).len()).collect();
        assert_eq!(counts, vec![200, 244, 68, 151]);
        let blitz = catalog
            .entries()
            .iter()
            .filter(|e| e.game == "blitz")
            .count();
        let forge = catalog
            .entries()
            .iter()
            .filter(|e| e.game == "forge")
            .count();
        let slicer = catalog
            .entries()
            .iter()
            .filter(|e| e.game == "slicer")
            .count();
        assert_eq!((blitz, forge, slicer), (426, 107, 130));
        assert_eq!(blitz + forge + slicer, catalog.len());
    }

    #[test]
    fn catalog_lookup_and_validation() {
        let catalog = Catalog::load().expect("embedded catalog must parse");
        let first = catalog.get("mul:1x1").expect("mul:1x1 must exist");
        assert_eq!(first.part, 0);
        assert_eq!(first.game, "blitz");
        assert_eq!(first.topic_id, "P0");
        assert!(catalog.get("does-not-exist").is_none());

        let duplicate = vec![
            CatalogEntry {
                id: "a".into(),
                part: 0,
                game: "blitz".into(),
                topic_id: "P0".into(),
            },
            CatalogEntry {
                id: "a".into(),
                part: 0,
                game: "blitz".into(),
                topic_id: "P0".into(),
            },
        ];
        assert!(matches!(
            Catalog::from_entries(duplicate),
            Err(EngineError::Catalog(_))
        ));
    }
}
