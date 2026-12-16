use serde_json::{json, Value};
use std::collections::HashMap;
type Counters = HashMap<String, (u64, u64)>;
fn delta(previous: &mut Option<Counters>, snapshot: &Value) -> Value {
    let Some(rows) = snapshot.as_array() else {
        *previous = None;
        return json!([]);
    };
    let mut current = Counters::new();
    let mut result = Vec::new();
    for row in rows {
        let Some(id) = row["id"].as_str() else {
            continue;
        };
        let Some(node) = row["chains"][0].as_str() else {
            continue;
        };
        if matches!(
            node,
            "DIRECT" | "REJECT" | "REJECT-DROP" | "PASS" | "COMPATIBLE"
        ) {
            continue;
        }
        let up = row["upload"].as_u64().unwrap_or(0);
        let down = row["download"].as_u64().unwrap_or(0);
        if current.insert(id.to_string(), (up, down)).is_some() {
            continue;
        }
        let Some(old) = previous.as_ref() else {
            continue;
        };
        let &(u, d) = old.get(id).unwrap_or(&(0, 0));
        let (up, down) = (up.saturating_sub(u), down.saturating_sub(d));
        if up + down == 0 {
            continue;
        }
        let meta = &row["metadata"];
        let path = meta["processPath"].as_str().unwrap_or("");
        let app = path
            .split('/')
            .find_map(|x| x.strip_suffix(".app"))
            .or_else(|| meta["process"].as_str().filter(|x| !x.is_empty()))
            .or_else(|| path.rsplit(['/', '\\']).next().filter(|s| !s.is_empty()))
            .unwrap_or("未知应用");
        let host = meta["host"]
            .as_str()
            .filter(|x| !x.is_empty())
            .unwrap_or("未提供域名");
        result.push(json!([app, host, up, down]));
    }
    *previous = Some(current);
    Value::Array(result)
}
use std::cell::RefCell;
thread_local! {
 static DATA: RefCell<Vec<u8>> = RefCell::new(Vec::new());
 static STATE: RefCell<Option<Counters>> = RefCell::new(None);
}
#[no_mangle]
pub extern "C" fn input(size: usize) -> *mut u8 {
    DATA.with(|cell| {
        let mut bytes = cell.borrow_mut();
        bytes.resize(size, 0);
        bytes.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn sample() -> usize {
    DATA.with(|cell| {
        let mut bytes = cell.borrow_mut();
        let snapshot = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
        let result = STATE.with(|s| delta(&mut s.borrow_mut(), &snapshot));
        *bytes = serde_json::to_vec(&result).unwrap();
        bytes.len()
    })
}
#[no_mangle]
pub extern "C" fn output() -> *const u8 {
    DATA.with(|cell| cell.borrow().as_ptr())
}
#[test]
fn windows_path() {
    let mut state = Some(Counters::new());
    let row = json!({"id":"win","chains":["proxy"],"upload":5,"metadata":{"processPath":r"C:\Apps\Browser.exe"}});
    assert_eq!(
        delta(&mut state, &json!([row])),
        json!([["Browser.exe", "未提供域名", 5, 0]])
    );
}
#[test]
fn connection_deltas() {
    let mut p = None;
    let row = |id: &str, n: u64, chain: &str| json!({"id":id,"chains":[chain],"upload":n,"download":2*n,"metadata":{"processPath":"/Applications/X.app/Contents/Helpers/Y.app/test","host":"example.org"}});
    assert_eq!(delta(&mut p, &json!([row("a", 10, "proxy")])), json!([]));
    assert_eq!(
        delta(
            &mut p,
            &json!([
                row("a", 12, "proxy"),
                row("b", 99, "DIRECT"),
                row("c", 4, "proxy")
            ])
        ),
        json!([["X", "example.org", 2, 4], ["X", "example.org", 4, 8]])
    );
    assert_eq!(delta(&mut p, &json!([row("a", 12, "proxy")])), json!([]));
    delta(&mut p, &Value::Null);
    assert_eq!(delta(&mut p, &json!([row("a", 16, "proxy")])), json!([]));
}
