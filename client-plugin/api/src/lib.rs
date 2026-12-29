//! The caller must be the client plugin of the initiating app.
//! Authorize returns an opaque request id. Open github/?request=<id> in Home
//! for approval. Only GitHub's own view can set up Vault or edit other grants.
pub const SERVICE: &str = "github";

use psio::{JsonText, PsszPack, PsszUnpack, ToPsszSchema};

/// Repository read permission for an app. An absent grant gives no access.
#[derive(Clone, Default, Debug, PartialEq, Eq, PsszPack, PsszUnpack, ToPsszSchema, JsonText)]
pub struct RepoAccess {
    pub grant: Option<[u8; 16]>,
    pub pending: bool,
    pub declined: bool,
}

/// A Git branch and the 20-byte object ID it names.
#[derive(Clone, Debug, PartialEq, Eq, PsszPack, PsszUnpack, ToPsszSchema, JsonText)]
pub struct BranchTip {
    pub name: String,
    pub sha: [u8; 20],
}

/// A commit and the first 180 characters of its subject.
#[derive(Clone, Debug, PartialEq, Eq, PsszPack, PsszUnpack, ToPsszSchema, JsonText)]
pub struct CommitSummary {
    pub sha: [u8; 20],
    pub summary: String,
}

psibase_client_plugin::interface! {
    pub trait Api = "github" {
        fn login(user: String, service: String, chain: String);
        fn status(repo: String) -> String;
        /// Stream an opaque revision of the initiating app's own grants.
        /// The revision is for cache invalidation only. Authorize operations separately.
        fn access_revision() -> String;
        fn authorize(repo: String, write: bool) -> String;
        /// Ask once for the authenticated GitHub login and numeric user ID.
        /// Open /?request=<id> in @github. Only the initiating app may poll.
        fn authorize_identity() -> String;
        fn poll(id: String) -> String;
        fn release(repo: String);
        /// A JSON-encoded Operation, never a URL, arbitrary body or headers.
        fn execute(repo: String, grant: String, job: String, operation: String) -> String;
        fn cancel(repo: String, job: String);
        /// Request a repository read grant, never write, discovery or identity access.
        fn request_repository(repo: String) -> [u8; 16];
        /// Check the caller's read grant for one repository.
        fn repository_access(repo: String) -> RepoAccess;
        /// Collect a repository decision. Identity and account-wide requests are excluded.
        fn poll_repository(id: [u8; 16]) -> RepoAccess;
        /// The first 100 branch names and object IDs. Read only.
        fn repository_branches(repo: String, grant: [u8; 16], job: [u8; 16]) -> Vec<BranchTip>;
        /// Up to five subjects starting at the supplied commit. Read only.
        fn recent_commits(repo: String, grant: [u8; 16], job: [u8; 16], sha: [u8; 20]) -> Vec<CommitSummary>;
        // Only github/view can call these methods.
        /// GitHub view only. Read a repository without any write operation.
        fn browse(repo: String, operation: String) -> String;
        /// GitHub view only. Look up the current token owner on GitHub.
        fn profile(repo: String) -> String;
        /// GitHub view only. Ask Vault to approve profile lookup on a saved token.
        fn extend_profile(repo: String, ticket: String) -> String;
        /// GitHub view only. Create local Git clones with the user's permission.
        fn git_repo(request: String) -> String;
        /// Owner-only live PQL over the local connection and grant catalog.
        fn live(query: Vec<u8>) -> psibase_client_plugin::live::Live;
        fn settings() -> String;
        fn request(id: String) -> String;
        fn decide(id: String, allow: bool);
        fn connect(repo: String, write: bool, ticket: String) -> String;
        fn disconnect(repo: String);
        fn revoke(repo: String, app: String);
        fn branches(repo: String, page: u32) -> String;
    }
}

pub fn provider() -> api::Proxy<psibase_client_plugin::Remote> {
    api::Proxy(psibase_client_plugin::Remote::new(SERVICE).timeout(0))
}
