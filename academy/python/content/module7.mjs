// Module 7 — Towards AI Engineering (FORGE 7).
//
// NumPy arrays and vectorisation, logistic regression implemented from
// scratch (stable sigmoid, log-loss, gradients, training, prediction),
// leak-free data preparation, classification metrics on imbalanced data,
// baseline and threshold selection on validation, honest evaluation, and
// critical reading/repair of AI-written code. NumPy + standard library only:
// no PyTorch, TensorFlow, scikit-learn or new package.

export const MODULE7 = {
  id: "towards-ai-engineering",
  title: "Towards AI Engineering",
  summary: "Think in NumPy arrays and shapes, build logistic regression from scratch with stable numerical code, prepare data without leakage, choose thresholds on validation, evaluate imbalanced classifiers honestly and audit AI-written ML code.",
  recap: "On mobile: Python for AI; Advanced functions, idiomatic Python; Classes and objects; The AI wrote this for you; Writing clean code. Here: arrays, masks, broadcasting and matrix products in NumPy, a complete logistic regression implemented without a library, a leak-free train/validation/test workflow with imbalanced metrics, and Project 7 — a churn model from scratch.",
  requires: [],
  exercises: [
    {
      id: "py7.numpy-shapes",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Arrays, shapes and axes",
      mobile: ["py-ia-1"],
      concepts: ["numpy-arrays", "functions"],
      goal: "Read a 2D feature matrix along the right axis: shape, column means, population standard deviations and centred rows via broadcasting.",
      instructions: [
        "Write column_profile(X) for a 2D numeric array-like with shape (rows, columns), at least one row and one column, finite values only. Convert X to a float NumPy array; raise ValueError for a non-2D input, an empty array, or non-finite values.",
        "Return {\"shape\": (rows, columns), \"means\": ..., \"stds\": ..., \"centered\": ...}: shape is a tuple of Python ints; means = mean of each column (axis 0); stds = population standard deviation of each column (NumPy default ddof=0); centered = X - means using broadcasting, same shape as X.",
        "Do not compute per-row summaries for means or stds: NumPy arrays know which axis a reduction follows. centred must subtract each column's mean from that column on every row.",
      ],
      starter: String.raw`import numpy as np


def column_profile(X):
    ...


X = [[1, 2, 3], [3, 4, 5]]
p = column_profile(X)
print(p["shape"], p["means"])
`,
      solution: String.raw`import numpy as np


def column_profile(X):
    arr = np.asarray(X, dtype=float)
    if arr.ndim != 2 or arr.shape[0] == 0 or arr.shape[1] == 0:
        raise ValueError("X must be a non-empty 2D matrix")
    if not np.all(np.isfinite(arr)):
        raise ValueError("X must contain finite numbers only")
    means = np.mean(arr, axis=0)
    stds = np.std(arr, axis=0)
    centered = arr - means
    return {"shape": (int(arr.shape[0]), int(arr.shape[1])), "means": means, "stds": stds, "centered": centered}


X = [[1, 2, 3], [3, 4, 5]]
p = column_profile(X)
print(p["shape"], p["means"])
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def test_example():
    """Shape, column means, population stds and broadcast centering match the example."""
    got = column_profile([[1, 2, 3], [3, 4, 5]])
    assert got["shape"] == (2, 3), got["shape"]
    assert_allclose(got["means"], [2.0, 3.0, 4.0])
    assert_allclose(got["stds"], [1.0, 1.0, 1.0])
    assert_allclose(got["centered"], [[-1.0, -1.0, -1.0], [1.0, 1.0, 1.0]])
    assert got["centered"].shape == (2, 3) and np.asarray(got["means"]).shape == (3,)

def test_axes_are_columns_not_rows():
    """A 3x2 matrix with unequal rows and columns has means/stds of length 2 (axis 0), not length 3."""
    X = [[0, 10], [2, 10], [4, 10]]
    got = column_profile(X)
    assert got["shape"] == (3, 2) and got["means"].shape == (2,)
    assert_allclose(got["means"], [2.0, 10.0])
    assert_allclose(got["stds"], [1.632993161855452, 0.0])
    assert_allclose(got["centered"][0], [-2.0, 0.0])
    assert np.all(np.isfinite(got["centered"]))

def test_invalid_inputs():
    """1D, 3D, empty, ragged and non-finite matrices raise ValueError."""
    for bad in [[], [1, 2, 3], [[1, 2], [3]], [[[1]]], [[1, float("nan")]], [[float("inf"), 2]], [[1, 2], [3, "x"]]]:
        try:
            column_profile(bad)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {bad!r}")

def test_random_matrices():
    """Random matrices (different at every test run) match an independent loop reference."""
    rnd = _random.Random(SEED)
    for _ in range(20):
        rows, cols = rnd.randint(1, 6), rnd.randint(1, 6)
        X = [[rnd.uniform(-5, 5) for _ in range(cols)] for _ in range(rows)]
        got = column_profile(X)
        assert got["shape"] == (rows, cols)
        means = [sum(X[r][c] for r in range(rows)) / rows for c in range(cols)]
        stds = [(sum((X[r][c] - means[c]) ** 2 for r in range(rows)) / rows) ** 0.5 for c in range(cols)]
        assert size_ok(got["means"], cols) and size_ok(got["stds"], cols)
        for c in range(cols):
            assert abs(float(got["means"][c]) - means[c]) < 1e-9
            assert abs(float(got["stds"][c]) - stds[c]) < 1e-9
            for r in range(rows):
                assert abs(float(got["centered"][r][c]) - (X[r][c] - means[c])) < 1e-9

def size_ok(arr, n):
    return tuple(np.asarray(arr).shape) == (n,)
`,
      wrong: [
        String.raw`import numpy as np


def column_profile(X):
    arr = np.asarray(X, dtype=float)
    if arr.ndim != 2 or arr.size == 0:
        raise ValueError("bad X")
    return {"shape": arr.shape, "means": np.mean(arr, axis=1), "stds": np.std(arr, axis=1), "centered": arr - np.mean(arr)}


X = [[1, 2, 3], [3, 4, 5]]
p = column_profile(X)
print(p["shape"], p["means"])
`,
        String.raw`import numpy as np


def column_profile(X):
    arr = np.asarray(X, dtype=float)
    if arr.ndim != 2 or arr.size == 0:
        raise ValueError("bad X")
    means = arr.mean(axis=0)
    stds = arr.std(axis=0, ddof=1)
    return {"shape": (arr.shape[0], arr.shape[1]), "means": means, "stds": stds, "centered": arr - means}


X = [[1, 2, 3], [3, 4, 5]]
p = column_profile(X)
print(p["shape"], p["means"])
`,
      ],
      hints: [
        "np.asarray(X, dtype=float) turns lists into an array; check arr.ndim == 2, both dimensions > 0 and np.all(np.isfinite(arr)).",
        "axis=0 reduces over rows and leaves one value per column. np.std defaults to ddof=0 (population standard deviation).",
        "For centering, a 1D means array of length columns broadcasts across rows: arr - means has the original (rows, columns) shape.",
      ],
      docs: [
        ["Array shape", "arr.shape is (rows, columns) for a 2D matrix. Keeping it explicit catches transposed or flattened data early."],
        ["Axis reductions", "axis=0 computes one value per column (across rows); axis=1 computes one value per row (across columns)."],
        ["Broadcasting", "NumPy aligns shapes from the right: (rows, cols) - (cols,) subtracts each column mean from that column on every row without a loop."],
      ],
      takeaway: "In NumPy, naming the axis is half the work: axis 0 reduces rows into columns.",
      skill: "python.numpy-arrays.write",
    },
    {
      id: "py7.numpy-masks",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Boolean masks and class profiles",
      mobile: ["py-ia-1"],
      concepts: ["numpy-arrays", "loops"],
      goal: "Use boolean masks and row indexing to count classes and compare their average feature profiles — the first look at class imbalance.",
      instructions: [
        "Write class_profile(X, y) for a 2D numeric feature matrix X (shape (n, d), non-empty, finite) and a 1D label array y of length n containing only 0 (negative) and 1 (positive), with both classes present. Raise ValueError on wrong dimensions, length mismatch, non-finite values, labels other than 0/1, or a missing class.",
        "Return {\"counts\": {\"negative\": int, \"positive\": int}, \"positive_rate\": float, \"means\": {\"negative\": 1D array, \"positive\": 1D array}}. positive_rate is positive / n as a fraction between 0 and 1.",
        "Use boolean masks (for example mask = y == 1) and NumPy indexing X[mask] to select rows, then reduce along axis 0. The two mean arrays each have shape (d,) and compare feature by feature; do not return per-row averages.",
      ],
      starter: String.raw`import numpy as np


def class_profile(X, y):
    ...


X = [[1, 2], [3, 4], [10, 0]]
y = [0, 0, 1]
print(class_profile(X, y))
`,
      solution: String.raw`import numpy as np


def class_profile(X, y):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0:
        raise ValueError("X must be a non-empty 2D matrix")
    if y.ndim != 1 or y.shape[0] != X.shape[0]:
        raise ValueError("y must be a 1D array with one label per row")
    if not np.all(np.isfinite(X)):
        raise ValueError("X must contain finite numbers only")
    if y.dtype == bool:
        y = y.astype(int)
    if not np.all((y == 0) | (y == 1)):
        raise ValueError("y must contain only 0 and 1")
    y = y.astype(int)
    neg = y == 0
    pos = y == 1
    n_pos = int(pos.sum())
    n_neg = int(neg.sum())
    if n_pos == 0 or n_neg == 0:
        raise ValueError("both classes must be present")
    return {
        "counts": {"negative": n_neg, "positive": n_pos},
        "positive_rate": float(n_pos / len(y)),
        "means": {"negative": X[neg].mean(axis=0), "positive": X[pos].mean(axis=0)},
    }


X = [[1, 2], [3, 4], [10, 0]]
y = [0, 0, 1]
print(class_profile(X, y))
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def test_example_and_imbalance():
    """Counts, positive rate as a fraction and per-class feature means follow the boolean masks."""
    got = class_profile([[1, 2], [3, 4], [10, 0]], [0, 0, 1])
    assert got["counts"] == {"negative": 2, "positive": 1}
    assert abs(got["positive_rate"] - 1 / 3) < 1e-12
    assert_allclose(got["means"]["negative"], [2.0, 3.0])
    assert_allclose(got["means"]["positive"], [10.0, 0.0])
    assert got["means"]["negative"].shape == (2,)
    # Rare positives: accuracy of always predicting 0 would already be 90%.
    X = [[i, i * 2] for i in range(10)]
    y = [0] * 9 + [1]
    got = class_profile(X, y)
    assert got["counts"] == {"negative": 9, "positive": 1}
    assert abs(got["positive_rate"] - 0.1) < 1e-12
    assert_allclose(got["means"]["negative"], [4.0, 8.0])
    assert_allclose(got["means"]["positive"], [9.0, 18.0])

def test_label_types_and_row_order():
    """Boolean/float 0-1 labels work; permuting rows with labels keeps each class mean unchanged."""
    X = np.array([[1.0, 10.0], [2.0, 20.0], [7.0, 70.0], [9.0, 90.0]])
    y = np.array([0, 0, 1, 1])
    a = class_profile(X, y)
    order = [3, 0, 2, 1]
    b = class_profile(X[order], y[order])
    assert_allclose(a["means"]["negative"], b["means"]["negative"])
    assert_allclose(a["means"]["positive"], b["means"]["positive"])
    assert class_profile(X, [False, False, True, True])["counts"] == {"negative": 2, "positive": 2}
    assert class_profile(X, [0.0, 0.0, 1.0, 1.0])["counts"] == {"negative": 2, "positive": 2}

def test_invalid_inputs_and_single_class():
    """Wrong shapes, non-finite values, non-binary labels and a missing class raise ValueError."""
    X = [[1, 2], [3, 4], [5, 6]]
    for bad_X, bad_y in [
        ([[1, 2], [3, 4]], [0, 1, 0]),
        ([1, 2, 3], [0, 1, 0]),
        (X, [0, 1]),
        (X, [[0], [1], [0]]),
        (X, [0, 2, 1]),
        (X, [0, 0, 0]),
        (X, [1, 1, 1]),
        ([[1, 2], [3, float("nan")], [5, 6]], [0, 1, 0]),
    ]:
        try:
            class_profile(bad_X, bad_y)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {bad_X!r}, {bad_y!r}")

def test_random_class_profiles():
    """Random matrices and binary labels (different at every test run) match loop-computed class means."""
    rnd = _random.Random(SEED)
    for _ in range(15):
        n, d = rnd.randint(4, 15), rnd.randint(1, 5)
        X = [[rnd.uniform(-3, 3) for _ in range(d)] for _ in range(n)]
        y = [rnd.randint(0, 1) for _ in range(n)]
        if all(v == 0 for v in y):
            y[0] = 1
        if all(v == 1 for v in y):
            y[0] = 0
        got = class_profile(X, y)
        pos = [i for i, v in enumerate(y) if v == 1]
        neg = [i for i, v in enumerate(y) if v == 0]
        assert got["counts"] == {"negative": len(neg), "positive": len(pos)}
        assert abs(got["positive_rate"] - len(pos) / n) < 1e-12
        for cls, idx in [("positive", pos), ("negative", neg)]:
            exp = [sum(X[i][j] for i in idx) / len(idx) for j in range(d)]
            assert_allclose(got["means"][cls], exp)
`,
      wrong: [
        String.raw`import numpy as np


def class_profile(X, y):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    n = len(y)
    return {
        "counts": {"negative": int((y == 0).sum()), "positive": int((y == 1).sum())},
        "positive_rate": float((y == 1).sum() / n),
        "means": {"negative": X.mean(axis=0), "positive": X.mean(axis=0)},
    }


X = [[1, 2], [3, 4], [10, 0]]
y = [0, 0, 1]
print(class_profile(X, y))
`,
        String.raw`import numpy as np


def class_profile(X, y):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if X.ndim != 2 or y.ndim != 1 or len(y) != len(X):
        raise ValueError("bad shapes")
    pos = X[y == 1]
    neg = X[y == 0]
    if len(pos) == 0 or len(neg) == 0:
        raise ValueError("two classes required")
    return {
        "counts": {"negative": int(len(neg)), "positive": int(len(pos))},
        "positive_rate": float(100 * len(pos) / len(y)),
        "means": {"negative": neg.mean(axis=1), "positive": pos.mean(axis=1)},
    }


X = [[1, 2], [3, 4], [10, 0]]
y = [0, 0, 1]
print(class_profile(X, y))
`,
      ],
      hints: [
        "Turn X and y into arrays; check X is 2D non-empty, y is 1D with one label per row, labels are only 0/1 and both masks have at least one row.",
        "mask = y == 1 selects positive rows; X[mask] has shape (n_positive, d). Reduce over rows with .mean(axis=0) to get one value per feature.",
        "positive_rate is a fraction (n_pos / n), not a percentage. Keep int(...) for counts and float(...) for the rate.",
      ],
      docs: [
        ["Boolean masks", "y == 1 returns a boolean array of the same length; X[mask] keeps only rows where the mask is True."],
        ["Class imbalance", "When positives are rare, a positive rate of 0.1 means a dummy model that always predicts 0 already gets 90% accuracy — a baseline you must beat."],
        ["Axis 0 on selected rows", "After selecting rows, .mean(axis=0) averages each feature over the selected customers."],
      ],
      takeaway: "A boolean mask selects the rows of a class; comparing class means is the first check before modelling.",
      skill: "python.numpy-arrays.write",
    },
    {
      id: "py7.numpy-linear",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Matrix products and broadcasting, without loops",
      mobile: ["py-ia-1"],
      concepts: ["numpy-arrays", "functions"],
      goal: "Compute linear scores with a matrix product and centre/scale columns with broadcasting — including a zero-variance column that must not divide by zero.",
      instructions: [
        "Write linear_scores(X, w, b): X is a 2D finite matrix (n, d), w is a 1D finite weight vector of length d, b is a finite numeric scalar (not a bool). Return a 1D float NumPy array of length n equal to X @ w + b. Raise ValueError for wrong shapes, empty input or non-finite values.",
        "Write scale_with(X, mean, std): X is a 2D finite matrix (n, d); mean and std are 1D finite arrays of length d with std >= 0. Return (X - mean) / scale as a float array of shape (n, d), where scale is std except that a std of 0 is replaced by 1.0 so a constant column is only centred, never divided by zero.",
        "Both functions must use NumPy operations (matrix product, broadcasting) rather than Python loops over rows; a zero-variance column must not produce NaN or inf.",
      ],
      starter: String.raw`import numpy as np


def linear_scores(X, w, b):
    ...


def scale_with(X, mean, std):
    ...


X = np.array([[1.0, 2.0], [3.0, 4.0]])
print(linear_scores(X, np.array([0.5, -1.0]), 0.2))
print(scale_with(X, np.array([2.0, 2.0]), np.array([1.0, 0.0])))
`,
      solution: String.raw`import numpy as np


def _matrix(X):
    arr = np.asarray(X, dtype=float)
    if arr.ndim != 2 or arr.shape[0] == 0 or arr.shape[1] == 0 or not np.all(np.isfinite(arr)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    return arr


def linear_scores(X, w, b):
    arr = _matrix(X)
    weights = np.asarray(w, dtype=float)
    if weights.ndim != 1 or weights.shape[0] != arr.shape[1] or not np.all(np.isfinite(weights)):
        raise ValueError("w must be a finite 1D vector matching the columns of X")
    if isinstance(b, bool) or not np.isscalar(b) or not np.isfinite(float(b)):
        raise ValueError("b must be a finite scalar")
    return arr @ weights + float(b)


def scale_with(X, mean, std):
    arr = _matrix(X)
    mean = np.asarray(mean, dtype=float)
    std = np.asarray(std, dtype=float)
    if mean.ndim != 1 or mean.shape[0] != arr.shape[1] or not np.all(np.isfinite(mean)):
        raise ValueError("mean must be a finite 1D vector matching the columns of X")
    if std.ndim != 1 or std.shape[0] != arr.shape[1] or not np.all(np.isfinite(std)) or np.any(std < 0):
        raise ValueError("std must be a finite non-negative 1D vector matching the columns of X")
    scale = np.where(std == 0, 1.0, std)
    return (arr - mean) / scale


X = np.array([[1.0, 2.0], [3.0, 4.0]])
print(linear_scores(X, np.array([0.5, -1.0]), 0.2))
print(scale_with(X, np.array([2.0, 2.0]), np.array([1.0, 0.0])))
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def test_linear_scores_examples_and_shape():
    """A matrix product plus a scalar bias produces one score per row, including single-column cases."""
    X = [[1.0, 2.0], [3.0, 4.0]]
    got = linear_scores(X, [0.5, -1.0], 0.2)
    assert got.shape == (2,)
    assert_allclose(got, [0.5 * 1 + -1.0 * 2 + 0.2, 0.5 * 3 + -1.0 * 4 + 0.2])
    assert_allclose(linear_scores([[5.0]], [2.0], -1.0), [9.0])
    assert_allclose(linear_scores([[0.0, 0.0]], [1.0, 2.0], 0.0), [0.0])

def test_scale_with_examples_and_zero_variance():
    """Broadcasting centres each column; a zero std is replaced by 1 instead of dividing by zero."""
    X = np.array([[1.0, 5.0], [3.0, 5.0], [5.0, 5.0]])
    with np.errstate(divide="raise", invalid="raise", over="raise"):
        got = scale_with(X, np.array([3.0, 5.0]), np.array([2.0, 0.0]))
    assert got.shape == (3, 2)
    assert_allclose(got, [[-1.0, 0.0], [0.0, 0.0], [1.0, 0.0]])
    assert np.all(np.isfinite(got))
    # A new row can still differ on a constant-training column: it is centred, not erased.
    new = scale_with([[10.0, 7.0]], np.array([3.0, 5.0]), np.array([2.0, 0.0]))
    assert_allclose(new, [[3.5, 2.0]])

def test_invalid_inputs():
    """Shape mismatches, non-finite values, negative std and non-scalar bias raise ValueError."""
    for call in [
        lambda: linear_scores([[1, 2]], [1], 0),
        lambda: linear_scores([1, 2], [1, 2], 0),
        lambda: linear_scores([[1, 2]], [1, float("nan")], 0),
        lambda: linear_scores([[1, 2]], [1, 2], [0.0]),
        lambda: linear_scores([[1, 2]], [1, 2], True),
        lambda: scale_with([[1, 2]], [1], [1, 1]),
        lambda: scale_with([[1, 2]], [1, float("inf")], [1, 1]),
        lambda: scale_with([[1, 2]], [1, 1], [1, -0.1]),
        lambda: scale_with([[1, float("nan")]], [0, 0], [1, 1]),
    ]:
        try:
            call()
        except ValueError:
            continue
        raise AssertionError("invalid input was accepted")

def test_random_against_loops():
    """Random matrices and weights (different at every test run) equal explicit loop computations."""
    rnd = _random.Random(SEED)
    for _ in range(20):
        n, d = rnd.randint(1, 8), rnd.randint(1, 6)
        X = [[rnd.uniform(-4, 4) for _ in range(d)] for _ in range(n)]
        w = [rnd.uniform(-2, 2) for _ in range(d)]
        b = rnd.uniform(-1, 1)
        got = linear_scores(X, w, b)
        exp = [sum(X[i][j] * w[j] for j in range(d)) + b for i in range(n)]
        assert_allclose(got, exp, rtol=1e-12, atol=1e-12)
        mean = [rnd.uniform(-2, 2) for _ in range(d)]
        std = [rnd.choice([0.0, rnd.uniform(0.1, 3)]) for _ in range(d)]
        scaled = scale_with(X, mean, std)
        exp2 = [[(X[i][j] - mean[j]) / (std[j] if std[j] != 0 else 1.0) for j in range(d)] for i in range(n)]
        assert_allclose(scaled, exp2, rtol=1e-12, atol=1e-12)
`,
      wrong: [
        String.raw`import numpy as np


def linear_scores(X, w, b):
    X = np.asarray(X, dtype=float)
    w = np.asarray(w, dtype=float)
    return np.dot(w, X) + b


def scale_with(X, mean, std):
    X = np.asarray(X, dtype=float)
    return (X - mean) / std


X = np.array([[1.0, 2.0], [3.0, 4.0]])
print(linear_scores(X, np.array([0.5, -1.0]), 0.2))
print(scale_with(X, np.array([2.0, 2.0]), np.array([1.0, 0.0])))
`,
        String.raw`import numpy as np


def linear_scores(X, w, b):
    X = np.asarray(X, dtype=float)
    w = np.asarray(w, dtype=float)
    return X @ w + float(b)


def scale_with(X, mean, std):
    X = np.asarray(X, dtype=float)
    mean = np.asarray(mean, dtype=float)
    std = np.asarray(std, dtype=float)
    return X - mean


X = np.array([[1.0, 2.0], [3.0, 4.0]])
print(linear_scores(X, np.array([0.5, -1.0]), 0.2))
print(scale_with(X, np.array([2.0, 2.0]), np.array([1.0, 0.0])))
`,
      ],
      hints: [
        "In linear_scores, X has shape (n, d) and w shape (d,): X @ w gives shape (n,); adding scalar b keeps that shape.",
        "In scale_with, a 1D mean/std of length d broadcasts across rows: (X - mean) / scale works directly for a 2D X.",
        "Use scale = np.where(std == 0, 1.0, std) so a zero-variance column is centred instead of divided by zero. Check shapes and finiteness before computing.",
      ],
      docs: [
        ["Matrix product @", "For X (n, d) and w (d,), X @ w returns one weighted sum per row, shape (n,). np.dot(w, X) is the wrong order unless shapes are square."],
        ["Broadcasting a vector", "A (d,) vector paired with a (n, d) matrix acts on the last axis (columns), giving an (n, d) result."],
        ["Zero variance", "A feature constant on the training data has std 0. Scaling by 1 leaves it centred at 0 instead of producing NaN/inf."],
      ],
      takeaway: "A model's linear score is one matrix product; preprocessing is one broadcast — shapes tell you both.",
      skill: "python.numpy-arrays.write",
    },
    {
      id: "py7.sigmoid-stable",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "A sigmoid that never overflows",
      mobile: ["py-ia-1"],
      concepts: ["logistic-regression-from-scratch", "numpy-arrays"],
      goal: "Turn any real score (logit) into a probability with a numerically stable sigmoid, including extreme ±1000 logits.",
      instructions: [
        "Write sigmoid(z) accepting a scalar or array-like of finite real numbers and returning a float NumPy array of the same shape (a 0-d array for a scalar). Raise ValueError for non-finite inputs (NaN/inf) or non-numeric input.",
        "The mathematical definition is 1 / (1 + exp(-z)), but computing exp(-z) directly overflows for large negative z. Implement the stable form: let e = exp(-|z|); return 1 / (1 + e) where z >= 0, and e / (1 + e) where z < 0. Both branches use exp of a non-positive number, so neither overflows.",
        "The result must be finite, in [0, 1], equal to 0.5 at z = 0, symmetric (sigmoid(-z) == 1 - sigmoid(z)), and raise no overflow/invalid warnings even under np.errstate(over=\"raise\", invalid=\"raise\", divide=\"raise\").",
      ],
      starter: String.raw`import numpy as np


def sigmoid(z):
    ...


print(sigmoid(0.0), sigmoid([-2.0, 2.0]))
`,
      solution: String.raw`import numpy as np


def sigmoid(z):
    arr = np.asarray(z, dtype=float)
    if arr.dtype == object or not np.all(np.isfinite(arr)):
        raise ValueError("z must contain finite numbers")
    e = np.exp(-np.abs(arr))
    out = np.where(arr >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
    return out.astype(float)


print(sigmoid(0.0), sigmoid([-2.0, 2.0]))
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def test_values_and_shapes():
    """Known values, 0.5 at zero, shape preservation for scalar/list/matrix and symmetry."""
    assert np.asarray(sigmoid(0.0)).shape == ()
    assert_allclose(sigmoid(0.0), 0.5)
    assert_allclose(sigmoid([-2.0, 0.0, 2.0]), [0.11920292202211755, 0.5, 0.8807970779778823], rtol=1e-12)
    m = np.array([[1.0, -1.0], [3.0, -3.0]])
    out = sigmoid(m)
    assert out.shape == (2, 2)
    assert_allclose(out + sigmoid(-m), 1.0, rtol=1e-12, atol=1e-15)

def test_extremes_no_overflow():
    """Extreme logits ±1000 and ±1e4 return finite 0/1 without any floating-point warning."""
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        out = sigmoid([-10000.0, -1000.0, -40.0, 0.0, 40.0, 1000.0, 10000.0])
    assert np.all(np.isfinite(out))
    assert out[0] == 0.0 and out[1] == 0.0
    assert out[-1] == 1.0 and out[-2] == 1.0
    assert abs(out[2] - 4.248354255291589e-18) < 1e-25
    assert abs(out[4] - 1.0) < 1e-15
    assert out[3] == 0.5

def test_monotonic_and_bounds():
    """Probabilities stay in [0, 1] and strictly increase across increasing logits."""
    z = np.linspace(-30, 30, 61)
    p = sigmoid(z)
    assert np.all((p >= 0) & (p <= 1))
    assert np.all(np.diff(p) >= 0)

def test_invalid_inputs():
    """NaN, positive/negative infinity and non-numeric values raise ValueError."""
    for bad in [float("nan"), float("inf"), float("-inf"), [0.0, float("inf")], ["x"], [1.0, None]]:
        try:
            sigmoid(bad)
        except (ValueError, TypeError):
            continue
        raise AssertionError(f"accepted invalid input {bad!r}")

def test_random_logits():
    """Random logits including large magnitudes (different at every test run) satisfy bounds and symmetry."""
    rnd = _random.Random(SEED)
    z = np.array([rnd.choice([-1, 1]) * 10 ** rnd.uniform(-2, 3) for _ in range(30)])
    p = sigmoid(z)
    assert np.all(np.isfinite(p)) and np.all((p >= 0) & (p <= 1))
    assert_allclose(p - sigmoid(-z), 2 * p - 1, atol=1e-12)
`,
      wrong: [
        String.raw`import numpy as np


def sigmoid(z):
    arr = np.asarray(z, dtype=float)
    return 1.0 / (1.0 + np.exp(-arr))


print(sigmoid(0.0), sigmoid([-2.0, 2.0]))
`,
        String.raw`import numpy as np


def sigmoid(z):
    arr = np.asarray(z, dtype=float)
    if not np.all(np.isfinite(arr)):
        raise ValueError("bad z")
    return 1.0 / (1.0 + np.exp(arr))


print(sigmoid(0.0), sigmoid([-2.0, 2.0]))
`,
      ],
      hints: [
        "np.asarray(z, dtype=float) keeps the input shape. Reject non-finite values and cast/return float.",
        "Avoid computing exp(-z) when z is very negative: exp(-|z|) is always between 0 and 1. Use e = np.exp(-np.abs(arr)).",
        "np.where(condition, a, b) selects 1/(1+e) for z >= 0 and e/(1+e) for z < 0; both branches only use e, so no overflow occurs.",
      ],
      docs: [
        ["Sigmoid", "sigmoid(z) = 1 / (1 + exp(-z)) maps a logit to a probability between 0 and 1; sigmoid(0) = 0.5."],
        ["Numerical overflow", "exp(1000) overflows float64 to inf. Equal alternative forms avoid it: using exp(-|z|) keeps the exponent non-positive."],
        ["Stable branch", "For z >= 0, 1/(1 + e); for z < 0, multiply numerator and denominator by exp(z) to get e/(1 + e) with e = exp(z)."],
      ],
      takeaway: "A probability function must work at extreme scores too: stable algebra prevents inf, NaN and warnings.",
      skill: "python.logistic-regression-from-scratch.write",
    },
    {
      id: "py7.log-loss-gradient",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Log-loss and its gradients, checked against finite differences",
      mobile: ["py-ia-1"],
      concepts: ["logistic-regression-from-scratch", "numpy-arrays"],
      goal: "Compute binary cross-entropy loss and exact gradients for logistic regression in a stable vectorised form, and verify them numerically.",
      instructions: [
        "Write loss_and_grads(X, y, w, b, l2=0.0) returning (loss, grad_w, grad_b). X is an (n, d) finite matrix, y is a length-n binary vector with values 0/1, w is a length-d finite vector, b is a finite scalar, and l2 is a finite non-negative number. Raise ValueError on invalid shapes, labels, empty data or non-finite values.",
        "Let z = X @ w + b. The data loss is the mean of [log(1 + exp(z)) - y*z], computed stably with np.logaddexp(0, z) (never log(1 + exp(z)) directly). Add L2 regularisation 0.5 * l2 * sum(w*w) to the loss. Return loss as a Python float.",
        "Let p = sigmoid(z) computed stably (use exp(-|z|)). Then grad_w = (X.T @ (p - y)) / n + l2 * w (1D array of length d) and grad_b = mean(p - y) (Python float). No overflow or invalid warnings for extreme logits; gradients must match finite differences of the loss.",
      ],
      starter: String.raw`import numpy as np


def loss_and_grads(X, y, w, b, l2=0.0):
    ...


X = np.array([[1.0, 2.0], [3.0, 4.0]])
y = np.array([0, 1])
print(loss_and_grads(X, y, np.array([0.1, -0.2]), 0.3))
`,
      solution: String.raw`import numpy as np


def _check(X, y, w, b, l2):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    w = np.asarray(w, dtype=float)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if y.ndim != 1 or len(y) != len(X) or not np.all((y == 0) | (y == 1)):
        raise ValueError("y must be a binary 1D vector matching rows of X")
    if w.ndim != 1 or len(w) != X.shape[1] or not np.all(np.isfinite(w)):
        raise ValueError("w must a finite vector matching columns of X")
    if isinstance(b, bool) or not np.isscalar(b) or not np.isfinite(float(b)):
        raise ValueError("b must be a finite scalar")
    if isinstance(l2, bool) or not np.isscalar(l2) or not np.isfinite(float(l2)) or float(l2) < 0:
        raise ValueError("l2 must be a finite non-negative number")
    return X, y, w, float(b), float(l2)


def loss_and_grads(X, y, w, b, l2=0.0):
    X, y, w, b, l2 = _check(X, y, w, b, l2)
    n = len(y)
    z = X @ w + b
    loss = float(np.mean(np.logaddexp(0.0, z) - y * z) + 0.5 * l2 * np.sum(w * w))
    e = np.exp(-np.abs(z))
    p = np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
    residual = p - y
    grad_w = (X.T @ residual) / n + l2 * w
    grad_b = float(np.mean(residual))
    return loss, grad_w, grad_b


X = np.array([[1.0, 2.0], [3.0, 4.0]])
y = np.array([0, 1])
print(loss_and_grads(X, y, np.array([0.1, -0.2]), 0.3))
`,
      tests: String.raw`import math as _math
import random as _random
import numpy as np
from numpy.testing import assert_allclose

def _reference(X, y, w, b, l2=0.0):
    X = np.asarray(X, dtype=float); y = np.asarray(y, dtype=float); w = np.asarray(w, dtype=float)
    z = X @ w + b
    # Independent scalar loop using math.log1p and the stable branch.
    losses = []
    residual = []
    for zi, yi in zip(z, y):
        if zi >= 0:
            losses.append(zi + _math.log1p(_math.exp(-zi)) - yi * zi)
            p = 1.0 / (1.0 + _math.exp(-zi))
        else:
            losses.append(_math.log1p(_math.exp(zi)) - yi * zi)
            e = _math.exp(zi)
            p = e / (1.0 + e)
        residual.append(p - yi)
    residual = np.array(residual)
    loss = sum(losses) / len(losses) + 0.5 * l2 * float(np.sum(w * w))
    return loss, (X.T @ residual) / len(y) + l2 * w, residual.mean()

def test_example_against_independent_reference():
    """Loss and gradients match an independent scalar-loop computation on a hand example."""
    X = np.array([[1.0, 2.0], [3.0, 4.0], [-1.0, 0.5]])
    y = np.array([0, 1, 1])
    w = np.array([0.1, -0.2])
    b = 0.3
    loss, gw, gb = loss_and_grads(X, y, w, b)
    rloss, rgw, rgb = _reference(X, y, w, b)
    assert isinstance(loss, float) and isinstance(gb, float)
    assert gw.shape == (2,)
    assert abs(loss - rloss) < 1e-12
    assert_allclose(gw, rgw, atol=1e-12)
    assert abs(gb - rgb) < 1e-12

def test_finite_difference_gradients():
    """Central finite differences of the loss agree with grad_w and grad_b on random data, with and without L2."""
    rnd = _random.Random(SEED)
    for l2 in (0.0, 0.3):
        n, d = 7, 3
        X = np.array([[rnd.uniform(-2, 2) for _ in range(d)] for _ in range(n)])
        y = np.array([rnd.randint(0, 1) for _ in range(n)])
        if len(set(y)) == 1:
            y[0] = 1 - y[0]
        w = np.array([rnd.uniform(-0.5, 0.5) for _ in range(d)])
        b = rnd.uniform(-0.5, 0.5)
        loss, gw, gb = loss_and_grads(X, y, w, b, l2)
        assert loss == loss  # finite
        eps = 1e-6
        for j in range(d):
            wp, wm = w.copy(), w.copy()
            wp[j] += eps; wm[j] -= eps
            num = (loss_and_grads(X, y, wp, b, l2)[0] - loss_and_grads(X, y, wm, b, l2)[0]) / (2 * eps)
            assert abs(num - gw[j]) < 1e-5, (j, num, gw[j])
        num_b = (loss_and_grads(X, y, w, b + eps, l2)[0] - loss_and_grads(X, y, w, b - eps, l2)[0]) / (2 * eps)
        assert abs(num_b - gb) < 1e-5

def test_l2_penalty_effect():
    """L2 adds 0.5*l2*w·w to the loss and l2*w to grad_w, leaving grad_b unchanged."""
    X = np.array([[1.0], [2.0], [-1.0]])
    y = np.array([0, 1, 0])
    w = np.array([0.8])
    b = -0.1
    l0, g0, gb0 = loss_and_grads(X, y, w, b, 0.0)
    l1, g1, gb1 = loss_and_grads(X, y, w, b, 2.5)
    assert abs((l1 - l0) - 0.5 * 2.5 * 0.64) < 1e-12
    assert abs((g1[0] - g0[0]) - 2.5 * 0.8) < 1e-12
    assert abs(gb1 - gb0) < 1e-12

def test_extreme_logits_are_stable():
    """Huge ± logits produce finite loss/gradients with no overflow or invalid warnings."""
    X = np.array([[1000.0], [-1000.0], [1000.0], [-1000.0]])
    y = np.array([1, 0, 1, 0])
    w = np.array([1.0])
    b = 0.0
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        loss, gw, gb = loss_and_grads(X, y, w, b)
    assert np.isfinite(loss) and np.all(np.isfinite(gw)) and np.isfinite(gb)
    assert abs(loss) < 1e-6
    assert_allclose(gw, [0.0], atol=1e-6)
    assert abs(gb) < 1e-6

def test_invalid_inputs():
    """Shape/label/l2 errors and non-finite values raise ValueError."""
    X = [[1.0, 2.0], [3.0, 4.0]]
    y = [0, 1]
    w = [0.1, 0.2]
    for args in [
        ([[1.0, 2.0]], y, w, 0.0, 0.0),
        (X, [0], w, 0.0, 0.0),
        (X, [0, 2], w, 0.0, 0.0),
        (X, y, [0.1], 0.0, 0.0),
        (X, y, w, float("nan"), 0.0),
        (X, y, w, 0.0, -1.0),
        ([[1.0, float("inf")], [2.0, 3.0]], y, w, 0.0, 0.0),
        ([], [], [], 0.0, 0.0),
    ]:
        try:
            loss_and_grads(*args)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {args!r}")
`,
      wrong: [
        String.raw`import numpy as np


def loss_and_grads(X, y, w, b, l2=0.0):
    X = np.asarray(X, dtype=float); y = np.asarray(y, dtype=float); w = np.asarray(w, dtype=float)
    n = len(y)
    z = X @ w + b
    p = 1.0 / (1.0 + np.exp(-z))
    loss = float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)) + 0.5 * l2 * np.sum(w * w))
    grad_w = X.T @ (p - y) / n + l2 * w
    return loss, grad_w, float(np.mean(p - y))


X = np.array([[1.0, 2.0], [3.0, 4.0]])
y = np.array([0, 1])
print(loss_and_grads(X, y, np.array([0.1, -0.2]), 0.3))
`,
        String.raw`import numpy as np


def loss_and_grads(X, y, w, b, l2=0.0):
    X = np.asarray(X, dtype=float); y = np.asarray(y, dtype=float); w = np.asarray(w, dtype=float)
    n = len(y)
    z = X @ w + b
    loss = float(np.mean(np.logaddexp(0.0, z) - y * z) + 0.5 * l2 * np.sum(w * w))
    e = np.exp(-np.abs(z))
    p = np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
    grad_w = X.T @ (y - p) / n
    grad_b = float(np.sum(y - p))
    return loss, grad_w, grad_b


X = np.array([[1.0, 2.0], [3.0, 4.0]])
y = np.array([0, 1])
print(loss_and_grads(X, y, np.array([0.1, -0.2]), 0.3))
`,
      ],
      hints: [
        "z = X @ w + b has shape (n,). Use np.logaddexp(0.0, z) rather than log(1 + exp(z)) so large positive logits do not overflow.",
        "For the probability, reuse the stable sigmoid: e = exp(-abs(z)); p = where(z >= 0, 1/(1+e), e/(1+e)).",
        "grad_w = X.T @ (p - y) / n + l2*w gives shape (d,); grad_b is the scalar mean(p - y). Check (p - y) shape (n,) against X (n, d).",
      ],
      docs: [
        ["Binary cross-entropy", "For label y in {0,1} and logit z, the stable loss of one row is logaddexp(0, z) - y*z; averaging over rows gives the mean log-loss."],
        ["Gradient of logistic loss", "With p = sigmoid(z), dLoss/dw = X.T @ (p - y) / n and dLoss/db = mean(p - y). This clean form is why logistic regression is easy to train by gradient descent."],
        ["L2 regularisation", "Adding 0.5 * l2 * sum(w^2) to the loss adds l2*w to grad_w, shrinking large weights; the bias is normally not penalised."],
        ["Finite differences", "A gradient can be checked numerically by perturbing one parameter by ±eps and comparing (loss+ - loss-)/(2eps); it is a bug detector, not a training method."],
      ],
      takeaway: "Check gradients numerically once, then trust the vectorised formula — with stable loss and sigmoid.",
      skill: "python.logistic-regression-from-scratch.write",
    },
    {
      id: "py7.logistic-train",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Train logistic regression with gradient descent",
      mobile: ["py-ia-1", "py-advanced-1"],
      concepts: ["logistic-regression-from-scratch", "numpy-arrays", "reproducible-analysis"],
      goal: "Implement the training loop from scratch in NumPy: zero initialisation, stable loss and gradients, simultaneous weight/bias updates, history of losses and optional L2.",
      instructions: [
        "Write train_logistic(X, y, lr=0.5, steps=200, l2=0.0) returning {\"w\": 1D array, \"b\": float, \"history\": 1D array}. X is an (n, d) finite matrix, y a length-n binary 0/1 vector, lr > 0, steps an integer >= 1, l2 >= 0; raise ValueError for invalid inputs or non-finite values.",
        "Initialise w = np.zeros(d) and b = 0.0. Repeat for each step: compute z = X @ w + b; record the current mean data loss plus 0.5 * l2 * sum(w*w) in history BEFORE updating; compute p with a stable sigmoid; compute grad_w = (X.T @ (p - y)) / n + l2*w and grad_b = mean(p - y); update w and b simultaneously from the old gradients.",
        "Return history as a float array of length steps (pre-update loss at each step), final w as a length-d array and final b as a Python float. Use vectorised NumPy operations and stable loss (np.logaddexp) and sigmoid (exp(-|z|)).",
      ],
      starter: String.raw`import numpy as np


def train_logistic(X, y, lr=0.5, steps=200, l2=0.0):
    ...


X = np.array([[1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.0, 0.0]])
y = np.array([1, 1, 1, 0])
out = train_logistic(X, y, lr=0.5, steps=100)
print(out["w"], out["b"], out["history"][0], out["history"][-1])
`,
      solution: String.raw`import numpy as np


def train_logistic(X, y, lr=0.5, steps=200, l2=0.0):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if y.ndim != 1 or len(y) != len(X) or not np.all((y == 0) | (y == 1)):
        raise ValueError("y must be a binary 1D vector matching rows of X")
    if isinstance(lr, bool) or not np.isscalar(lr) or not np.isfinite(float(lr)) or float(lr) <= 0:
        raise ValueError("lr must be a finite positive number")
    if isinstance(steps, bool) or not isinstance(steps, (int, np.integer)) or int(steps) < 1:
        raise ValueError("steps must be a positive integer")
    if isinstance(l2, bool) or not np.isscalar(l2) or not np.isfinite(float(l2)) or float(l2) < 0:
        raise ValueError("l2 must be a finite non-negative number")
    lr, steps, l2 = float(lr), int(steps), float(l2)
    n, d = X.shape
    w = np.zeros(d, dtype=float)
    b = 0.0
    history = np.empty(steps, dtype=float)
    for step in range(steps):
        z = X @ w + b
        history[step] = float(np.mean(np.logaddexp(0.0, z) - y * z) + 0.5 * l2 * np.sum(w * w))
        e = np.exp(-np.abs(z))
        p = np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
        residual = p - y
        grad_w = (X.T @ residual) / n + l2 * w
        grad_b = float(np.mean(residual))
        w = w - lr * grad_w
        b = b - lr * grad_b
    return {"w": w, "b": float(b), "history": history}


X = np.array([[1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.0, 0.0]])
y = np.array([1, 1, 1, 0])
out = train_logistic(X, y, lr=0.5, steps=100)
print(out["w"], out["b"], out["history"][0], out["history"][-1])
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def _reference_train(X, y, lr, steps, l2):
    X = np.asarray(X, dtype=float); y = np.asarray(y, dtype=float)
    n, d = X.shape
    w = np.zeros(d); b = 0.0; hist = []
    for _ in range(steps):
        z = X @ w + b
        hist.append(float(np.mean(np.logaddexp(0.0, z) - y * z) + 0.5 * l2 * np.sum(w * w)))
        p = np.array([1.0 / (1.0 + np.exp(-zi)) if zi >= 0 else np.exp(zi) / (1.0 + np.exp(zi)) for zi in z])
        gw = X.T @ (p - y) / n + l2 * w
        gb = float(np.mean(p - y))
        w = w - lr * gw
        b = b - lr * gb
    return w, float(b), np.array(hist)

def test_reference_small_exact():
    """Weights, bias and pre-update loss history match an independent reference loop exactly (to 1e-9)."""
    X = np.array([[1.0, 2.0], [3.0, 4.0], [-1.0, 0.5], [0.0, -2.0]])
    y = np.array([0, 1, 1, 0])
    out = train_logistic(X, y, lr=0.3, steps=40, l2=0.0)
    rw, rb, rh = _reference_train(X, y, 0.3, 40, 0.0)
    assert out["history"].shape == (40,) and out["w"].shape == (2,)
    assert isinstance(out["b"], float)
    assert_allclose(out["w"], rw, atol=1e-9)
    assert abs(out["b"] - rb) < 1e-9
    assert_allclose(out["history"], rh, atol=1e-9)
    assert abs(out["history"][0] - np.log(2.0)) < 1e-12, "loss at zero weights is ln 2"

def test_learns_separable_synthetic_data():
    """On separable synthetic data (seed varies), loss decreases and the model separates both classes."""
    rnd = _random.Random(SEED)
    n = 60
    X = np.array([[rnd.gauss(-1.5, 0.6), rnd.gauss(-1.0, 0.6)] for _ in range(n // 2)] + [[rnd.gauss(1.5, 0.6), rnd.gauss(1.0, 0.6)] for _ in range(n // 2)])
    y = np.array([0] * (n // 2) + [1] * (n // 2))
    out = train_logistic(X, y, lr=0.5, steps=300, l2=0.0)
    assert out["history"][-1] < out["history"][0]
    assert np.all(np.isfinite(out["history"])) and np.all(out["history"][1:] <= out["history"][:-1] + 1e-9)
    proba = 1.0 / (1.0 + np.exp(-(X @ out["w"] + out["b"])))
    acc = float(np.mean((proba >= 0.5).astype(int) == y))
    assert acc >= 0.95, acc
    # The returned final loss is the pre-update loss of the last step; the post-update loss is lower.
    loss_after = float(np.mean(np.logaddexp(0.0, X @ out["w"] + out["b"]) - y * (X @ out["w"] + out["b"])))
    assert loss_after < out["history"][-1]

def test_l2_shrinks_weights_and_matches_reference():
    """A large L2 term shrinks the weight norm and follows the regularised reference."""
    X = np.array([[1.0], [2.0], [3.0], [4.0]])
    y = np.array([0, 0, 1, 1])
    plain = train_logistic(X, y, lr=0.2, steps=80, l2=0.0)
    reg = train_logistic(X, y, lr=0.2, steps=80, l2=5.0)
    rw, rb, rh = _reference_train(X, y, 0.2, 80, 5.0)
    assert np.linalg.norm(reg["w"]) < np.linalg.norm(plain["w"])
    assert_allclose(reg["w"], rw, atol=1e-9)
    assert abs(reg["b"] - rb) < 1e-9
    assert_allclose(reg["history"], rh, atol=1e-9)

def test_extreme_lr_and_invalid_inputs():
    """Extreme logits with sensible lr stay finite; invalid args raise ValueError."""
    X = np.array([[1000.0], [-1000.0], [1000.0], [-1000.0]])
    y = np.array([1, 0, 1, 0])
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        out = train_logistic(X, y, lr=0.01, steps=5)
    assert np.all(np.isfinite(out["history"])) and np.all(np.isfinite(out["w"])) and np.isfinite(out["b"])
    X0 = [[1.0, 2.0], [3.0, 4.0]]; y0 = [0, 1]
    for kwargs in [{"lr": 0}, {"lr": -1}, {"lr": float("nan")}, {"steps": 0}, {"steps": 2.5}, {"steps": True}, {"l2": -0.1}, {"l2": float("inf")}]:
        try:
            train_logistic(X0, y0, **kwargs)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid kwargs {kwargs!r}")
    for Xb, yb in [([[1.0, 2.0]], [0, 1]), ([[1.0, 2.0], [3.0, 4.0]], [0, 2]), ([], []), ([[1.0, float("nan")]], [0])]:
        try:
            train_logistic(Xb, yb)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid data {Xb!r}, {yb!r}")
`,
      wrong: [
        String.raw`import numpy as np


def train_logistic(X, y, lr=0.5, steps=200, l2=0.0):
    X = np.asarray(X, dtype=float); y = np.asarray(y, dtype=float)
    n, d = X.shape
    w = np.zeros(d); b = 0.0; history = []
    for _ in range(steps):
        z = X @ w + b
        history.append(float(np.mean(np.logaddexp(0.0, z) - y * z)))
        e = np.exp(-np.abs(z)); p = np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
        w = w - lr * ((X.T @ (p - y)) / n)
    return {"w": w, "b": float(b), "history": np.array(history)}


X = np.array([[1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.0, 0.0]])
y = np.array([1, 1, 1, 0])
out = train_logistic(X, y, lr=0.5, steps=100)
print(out["w"], out["b"], out["history"][0], out["history"][-1])
`,
        String.raw`import numpy as np


def train_logistic(X, y, lr=0.5, steps=200, l2=0.0):
    X = np.asarray(X, dtype=float); y = np.asarray(y, dtype=float)
    n, d = X.shape
    w = np.zeros(d); b = 0.0; history = []
    for _ in range(steps):
        z = X @ w + b
        p = 1.0 / (1.0 + np.exp(-z))
        e = np.exp(-np.abs(z)); ps = np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
        gw = X.T @ (ps - y) / n + l2 * w
        gb = float(np.mean(ps - y))
        w = w - lr * gw
        b = b - lr * gb
        history.append(float(np.mean(np.logaddexp(0.0, X @ w + b) - y * (X @ w + b)) + 0.5 * l2 * np.sum(w * w)))
    return {"w": w, "b": float(b), "history": np.array(history)}


X = np.array([[1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.0, 0.0]])
y = np.array([1, 1, 1, 0])
out = train_logistic(X, y, lr=0.5, steps=100)
print(out["w"], out["b"], out["history"][0], out["history"][-1])
`,
      ],
      hints: [
        "Initialise w as np.zeros(d) and b as 0.0. In each step compute z = X @ w + b before updating anything, and store the loss in history[step].",
        "Use np.logaddexp(0.0, z) - y*z for stable loss and the stable sigmoid with exp(-abs(z)). Residual is p - y (shape n).",
        "grad_w = (X.T @ residual) / n + l2*w (shape d), grad_b = mean(residual) (scalar). Update w and b with the old gradients, then repeat; history is recorded before the update.",
      ],
      docs: [
        ["Gradient descent loop", "Repeat: compute loss and gradients at current parameters, record the loss, then move parameters a small step opposite the gradient (w -= lr * grad_w)."],
        ["Learning rate", "Too small learns slowly; too large can oscillate or diverge. With standardized features and logistic loss, lr around 0.1–1 usually works."],
        ["Loss history", "Recording the loss before each update gives steps values; the first is ln(2) at zero weights for binary labels, and a decreasing curve is a sanity check, not proof of generalisation."],
      ],
      takeaway: "Training is a short, explicit loop: stable loss, exact gradients, simultaneous update, recorded history.",
      skill: "python.logistic-regression-from-scratch.write",
    },
    {
      id: "py7.logistic-predict",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Probabilities and class decisions at a threshold",
      mobile: ["py-ia-1"],
      concepts: ["logistic-regression-from-scratch", "numpy-arrays"],
      goal: "Turn learned weights into stable probabilities with predict_proba and into 0/1 decisions at an explicit threshold with predict_class, respecting the boundary.",
      instructions: [
        "Write predict_proba(X, w, b) for a 2D finite matrix X (n, d), a finite 1D weight vector w of length d and a finite scalar b. Return a 1D float array of length n equal to sigmoid(X @ w + b), computed with the stable sigmoid (no overflow for extreme logits). Raise ValueError on wrong shapes, empty/non-finite values or bool/non-scalar bias.",
        "Write predict_class(X, w, b, threshold=0.5): validate threshold is a finite number (not bool) between 0 and 1 inclusive; compute probabilities with predict_proba; return a 1D integer array of 0/1 where probability >= threshold is class 1 (a value exactly on the threshold is positive). Invalid inputs raise ValueError.",
        "Threshold 0 predicts class 1 for every row; threshold 1 predicts class 1 only where the probability is exactly 1. The input threshold is a business decision supplied by the caller — never choose it silently from the same data being scored.",
      ],
      starter: String.raw`import numpy as np


def predict_proba(X, w, b):
    ...


def predict_class(X, w, b, threshold=0.5):
    ...


X = np.array([[0.0], [2.0], [-2.0]])
w = np.array([1.0])
print(predict_proba(X, w, 0.0))
print(predict_class(X, w, 0.0, 0.5))
`,
      solution: String.raw`import numpy as np


def _check_data(X, w, b):
    X = np.asarray(X, dtype=float)
    w = np.asarray(w, dtype=float)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if w.ndim != 1 or len(w) != X.shape[1] or not np.all(np.isfinite(w)):
        raise ValueError("w must be a finite vector matching columns of X")
    if isinstance(b, bool) or not np.isscalar(b) or not np.isfinite(float(b)):
        raise ValueError("b must be a finite scalar")
    return X, w, float(b)


def predict_proba(X, w, b):
    X, w, b = _check_data(X, w, b)
    z = X @ w + b
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e)).astype(float)


def predict_class(X, w, b, threshold=0.5):
    if isinstance(threshold, bool) or not np.isscalar(threshold) or not np.isfinite(float(threshold)) or not 0.0 <= float(threshold) <= 1.0:
        raise ValueError("threshold must be a finite number between 0 and 1")
    proba = predict_proba(X, w, b)
    return (proba >= float(threshold)).astype(int)


X = np.array([[0.0], [2.0], [-2.0]])
w = np.array([1.0])
print(predict_proba(X, w, 0.0))
print(predict_class(X, w, 0.0, 0.5))
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def test_proba_shapes_and_stable_values():
    """Probabilities are 1D, bounded, monotonic in the linear score and stable for extreme logits."""
    X = np.array([[0.0], [2.0], [-2.0]])
    p = predict_proba(X, [1.0], 0.0)
    assert p.shape == (3,) and p.dtype.kind == "f"
    assert_allclose(p, [0.5, 0.8807970779778823, 0.11920292202211755], rtol=1e-12)
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        extreme = predict_proba([[10000.0], [-10000.0]], [1.0], 0.0)
    assert extreme[0] == 1.0 and extreme[1] == 0.0 and np.all(np.isfinite(extreme))

def test_class_threshold_boundary_and_extremes():
    """Probability equal to threshold is class 1; thresholds 0 and 1 behave at the extremes; output is integer 0/1."""
    # At X=0, w=0, b=0 the probability is exactly 0.5.
    assert predict_class([[0.0]], [0.0], 0.0, 0.5).tolist() == [1]
    assert predict_class([[0.0]], [0.0], 0.0, 0.5001).tolist() == [0]
    X = np.array([[0.0], [2.0], [-2.0]])
    c = predict_class(X, [1.0], 0.0, 0.8)
    assert c.tolist() == [0, 1, 0] and c.dtype.kind in ("i", "u")
    assert predict_class(X, [1.0], 0.0, 0.0).tolist() == [1, 1, 1]
    assert predict_class(X, [1.0], 0.0, 1.0).tolist() == [0, 0, 0]
    assert predict_class([[10000.0]], [1.0], 0.0, 1.0).tolist() == [1]

def test_class_uses_probabilities_not_raw_logits():
    """A logit above 0.5 is not enough: the comparison happens after the sigmoid."""
    # z = 0.2 -> p = 0.5498; at threshold 0.8, raw z would be <0.8 and p also <0.8; z=0.7 -> p=0.668.
    X = np.array([[0.4], [0.9], [-0.2]])
    w = np.array([1.0])
    p = predict_proba(X, w, 0.0)
    got = predict_class(X, w, 0.0, 0.6)
    assert got.tolist() == (p >= 0.6).astype(int).tolist()
    assert got.tolist() == [0, 1, 0]

def test_invalid_inputs():
    """Bad shapes, non-finite values and thresholds outside [0, 1] or bool raise ValueError."""
    X = [[1.0, 2.0]]
    for call in [
        lambda: predict_proba([1.0, 2.0], [0.1, 0.2], 0.0),
        lambda: predict_proba(X, [0.1], 0.0),
        lambda: predict_proba(X, [0.1, float("nan")], 0.0),
        lambda: predict_proba(X, [0.1, 0.2], float("inf")),
        lambda: predict_proba(X, [0.1, 0.2], True),
        lambda: predict_proba([], [], 0.0),
        lambda: predict_class(X, [0.1, 0.2], 0.0, -0.01),
        lambda: predict_class(X, [0.1, 0.2], 0.0, 1.01),
        lambda: predict_class(X, [0.1, 0.2], 0.0, float("nan")),
        lambda: predict_class(X, [0.1, 0.2], 0.0, True),
    ]:
        try:
            call()
        except ValueError:
            continue
        raise AssertionError("invalid input was accepted")

def test_random_probabilities_and_classes():
    """Random matrices and weights (different at every test run) match an independent scalar reference."""
    rnd = _random.Random(SEED)
    for _ in range(20):
        n, d = rnd.randint(1, 8), rnd.randint(1, 4)
        X = [[rnd.uniform(-3, 3) for _ in range(d)] for _ in range(n)]
        w = [rnd.uniform(-2, 2) for _ in range(d)]
        b = rnd.uniform(-1, 1)
        t = rnd.random()
        p = predict_proba(X, w, b)
        c = predict_class(X, w, b, t)
        assert p.shape == (n,) and c.shape == (n,)
        for i in range(n):
            z = sum(X[i][j] * w[j] for j in range(d)) + b
            if z >= 0:
                exp_p = 1.0 / (1.0 + np.exp(-z))
            else:
                ez = np.exp(z)
                exp_p = ez / (1.0 + ez)
            assert abs(float(p[i]) - float(exp_p)) < 1e-12
            assert int(c[i]) == (1 if float(exp_p) >= t else 0)
`,
      wrong: [
        String.raw`import numpy as np


def predict_proba(X, w, b):
    X = np.asarray(X, dtype=float); w = np.asarray(w, dtype=float)
    z = X @ w + b
    return 1.0 / (1.0 + np.exp(-z))


def predict_class(X, w, b, threshold=0.5):
    X = np.asarray(X, dtype=float); w = np.asarray(w, dtype=float)
    return ((X @ w + b) >= threshold).astype(int)


X = np.array([[0.0], [2.0], [-2.0]])
w = np.array([1.0])
print(predict_proba(X, w, 0.0))
print(predict_class(X, w, 0.0, 0.5))
`,
        String.raw`import numpy as np


def predict_proba(X, w, b):
    X = np.asarray(X, dtype=float); w = np.asarray(w, dtype=float)
    z = X @ w + b
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e)).astype(float)


def predict_class(X, w, b, threshold=0.5):
    p = predict_proba(X, w, b)
    return (p > threshold).astype(int)


X = np.array([[0.0], [2.0], [-2.0]])
w = np.array([1.0])
print(predict_proba(X, w, 0.0))
print(predict_class(X, w, 0.0, 0.5))
`,
      ],
      hints: [
        "predict_proba uses the same logic as training: z = X @ w + b, e = exp(-abs(z)), then choose 1/(1+e) for z >= 0 and e/(1+e) for z < 0.",
        "predict_class validates threshold (finite, 0 <= threshold <= 1, reject bool), calls predict_proba, then returns (proba >= threshold).astype(int).",
        "Use >= so a probability exactly at the threshold is positive. Raw logits are not probabilities: compare z only after applying sigmoid.",
      ],
      docs: [
        ["Probability vs class", "A logistic model outputs a probability; a separate decision rule turns it into a class using a threshold."],
        ["Threshold boundary", "The rule proba >= threshold puts a row exactly at the threshold in the positive class; document and test the convention."],
        ["Threshold is a choice", "0.5 is not sacred: rare churn or asymmetric costs may justify another threshold, chosen on validation data for business reasons."],
      ],
      takeaway: "Separate the model's probabilities from the business threshold that turns them into decisions.",
      skill: "python.logistic-regression-from-scratch.write",
    },
    {
      id: "py7.split-scale",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Split first, then fit the scaler on training rows only",
      mobile: ["py-ia-1", "py-pratiques-1"],
      concepts: ["honest-model-evaluation", "numpy-arrays", "reproducible-analysis"],
      goal: "Split rows into train, validation and test with a seeded permutation, then compute scaling statistics on the training split only and apply them to all three splits — with no test or validation value influencing the scaler.",
      instructions: [
        "Write split_and_scale(X, y, seed=0, train=0.6, val=0.2) where X is a non-empty finite 2D matrix (n, d), y is a length-n 1D finite numeric vector, train and val are fractions with 0 < train < 1, 0 < val < 1, train + val < 1, and seed is an integer. Raise ValueError on invalid inputs, non-finite values or when a split would be empty.",
        "Sizes: n_train = floor(n * train) and n_val = floor(n * val); the test split gets the remainder. Require all three sizes >= 1. Shuffle rows reproducibly with np.random.default_rng(seed).permutation(n): train gets the first n_train indices, validation the next n_val, test the rest. Keep each row's label aligned with its features.",
        "Fit the scaler on X_train ONLY: mean = column mean of X_train and raw_std = column population std of X_train (ddof=0). Set scale = raw_std except columns with raw_std == 0 get scale 1.0. Transform train, validation and test as (X_split - mean) / scale using broadcasting and only these training statistics.",
        "Return {\"X_train\", \"y_train\", \"X_val\", \"y_val\", \"X_test\", \"y_test\", \"mean\", \"scale\"}: scaled feature arrays and aligned labels for each split (1D labels, 2D float features), plus the 1D mean and scale arrays of length d. Changing validation or test feature values must never change mean, scale, or the scaled training split.",
      ],
      starter: String.raw`import numpy as np


def split_and_scale(X, y, seed=0, train=0.6, val=0.2):
    ...


X = np.array([[i, i * 10.0] for i in range(10)])
y = np.arange(10)
out = split_and_scale(X, y, seed=0)
print(out["X_train"].shape, out["X_val"].shape, out["X_test"].shape, out["mean"], out["scale"])
`,
      solution: String.raw`import numpy as np


def split_and_scale(X, y, seed=0, train=0.6, val=0.2):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if X.ndim != 2 or X.shape[0] == 0 or X.shape[1] == 0 or not np.all(np.isfinite(X)):
        raise ValueError("X must be a non-empty finite 2D matrix")
    if y.ndim != 1 or len(y) != len(X) or not np.all(np.isfinite(y.astype(float))):
        raise ValueError("y must be a finite 1D vector matching rows of X")
    if isinstance(seed, bool) or not isinstance(seed, (int, np.integer)):
        raise ValueError("seed must be an integer")
    for name, v in (("train", train), ("val", val)):
        if isinstance(v, bool) or not np.isscalar(v) or not np.isfinite(float(v)) or not 0 < float(v) < 1:
            raise ValueError(f"{name} must be strictly between 0 and 1")
    train, val = float(train), float(val)
    if train + val >= 1.0:
        raise ValueError("train + val must be less than 1")
    n, d = X.shape
    n_train = int(np.floor(n * train))
    n_val = int(np.floor(n * val))
    if n_train < 1 or n_val < 1 or n - n_train - n_val < 1:
        raise ValueError("each split must contain at least one row")
    perm = np.random.default_rng(int(seed)).permutation(n)
    idx_train = perm[:n_train]
    idx_val = perm[n_train:n_train + n_val]
    idx_test = perm[n_train + n_val:]
    mean = X[idx_train].mean(axis=0)
    raw_std = X[idx_train].std(axis=0)
    scale = np.where(raw_std == 0, 1.0, raw_std)
    def scaled(idx):
        return (X[idx] - mean) / scale
    return {
        "X_train": scaled(idx_train), "y_train": y[idx_train].copy(),
        "X_val": scaled(idx_val), "y_val": y[idx_val].copy(),
        "X_test": scaled(idx_test), "y_test": y[idx_test].copy(),
        "mean": mean, "scale": scale,
    }


X = np.array([[i, i * 10.0] for i in range(10)])
y = np.arange(10)
out = split_and_scale(X, y, seed=0)
print(out["X_train"].shape, out["X_val"].shape, out["X_test"].shape, out["mean"], out["scale"])
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def test_sizes_coverage_and_alignment():
    """Splits have floor sizes, cover every row once and keep each row with its label."""
    n = 100
    X = np.array([[i, i * 10.0, (i % 7) - 3] for i in range(n)], dtype=float)
    y = np.arange(n)
    out = split_and_scale(X, y, seed=0, train=0.6, val=0.2)
    assert out["X_train"].shape == (60, 3) and out["X_val"].shape == (20, 3) and out["X_test"].shape == (20, 3)
    assert out["y_train"].shape == (60,) and out["y_val"].shape == (20,) and out["y_test"].shape == (20,)
    all_y = np.concatenate([out["y_train"], out["y_val"], out["y_test"]])
    assert sorted(all_y.tolist()) == list(range(n)), "every row appears exactly once"
    for name in ("train", "val", "test"):
        idx = out["y_" + name].astype(int)
        expected = (X[idx] - out["mean"]) / out["scale"]
        assert_allclose(out["X_" + name], expected, rtol=1e-12, atol=1e-12)

def test_reproducible_seed_and_different_seed():
    """The same seed gives identical splits; a different seed changes the permutation."""
    n = 80
    X = np.array([[i, i * 0.5] for i in range(n)], dtype=float)
    y = np.arange(n)
    a = split_and_scale(X, y, seed=3)
    b = split_and_scale(X, y, seed=3)
    c = split_and_scale(X, y, seed=4)
    for key in a:
        assert_allclose(a[key], b[key])
    assert not np.array_equal(a["y_train"], c["y_train"])
    assert sorted(np.concatenate([c["y_train"], c["y_val"], c["y_test"]]).tolist()) == list(range(n))

def test_scaler_uses_training_rows_only_no_leakage():
    """Changing validation/test rows or doubling their values leaves mean, scale and scaled training split unchanged."""
    rnd = _random.Random(SEED)
    n, d = 90, 3
    X = np.array([[rnd.uniform(-5, 5) for _ in range(d)] for _ in range(n)])
    y = np.arange(n)
    base = split_and_scale(X, y, seed=11, train=0.6, val=0.2)
    train_idx = base["y_train"].astype(int)
    assert_allclose(base["mean"], X[train_idx].mean(axis=0), rtol=1e-12)
    assert_allclose(base["scale"], np.where(X[train_idx].std(axis=0) == 0, 1.0, X[train_idx].std(axis=0)), rtol=1e-12)
    X2 = X.copy()
    other_idx = np.concatenate([base["y_val"], base["y_test"]]).astype(int)
    X2[other_idx] += 10000.0
    changed = split_and_scale(X2, y, seed=11, train=0.6, val=0.2)
    assert_allclose(changed["mean"], base["mean"], rtol=1e-12, atol=1e-12), "validation/test rows changed the scaler mean: leakage"
    assert_allclose(changed["scale"], base["scale"], rtol=1e-12, atol=1e-12), "validation/test rows changed the scaler scale: leakage"
    assert_allclose(changed["X_train"], base["X_train"], rtol=1e-12, atol=1e-12)
    assert not np.allclose(changed["X_test"], base["X_test"])

def test_constant_feature_and_invalid_inputs():
    """A zero-variance training column gets scale 1 and stays finite; bad fractions, small n and bad data raise ValueError."""
    X = np.array([[5.0, i] for i in range(20)], dtype=float)
    y = np.arange(20)
    out = split_and_scale(X, y, seed=1)
    assert out["scale"][0] == 1.0 and out["mean"][0] == 5.0
    assert np.all(out["X_train"][:, 0] == 0.0) and np.all(np.isfinite(out["X_train"]))
    Xb = [[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]]
    yb = [0, 1, 0]
    for kwargs in [{"train": 0.0}, {"train": 1.0}, {"val": 0.0}, {"val": 1.0}, {"train": 0.8, "val": 0.2}, {"train": float("nan")}, {"seed": 1.5}, {"seed": True}]:
        try:
            split_and_scale(np.array([[i, i * 2.0] for i in range(20)]), np.arange(20), **kwargs)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid kwargs {kwargs!r}")
    for Xbad, ybad in [(Xb, yb), ([[1.0, 2.0], [3.0, float("nan")], [5.0, 6.0]] * 7, list(range(21))), ([1.0, 2.0], [0, 1]), ([[1.0, 2.0], [3.0, 4.0]], [0, 1, 0])]:
        try:
            split_and_scale(Xbad, ybad)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid data {Xbad!r}, {ybad!r}")
    with np.errstate(divide="raise", invalid="raise", over="raise"):
        ok = split_and_scale(np.array([[2.0, 7.0] for _ in range(20)]), np.arange(20))
    assert np.all(np.isfinite(ok["X_train"]))
`,
      wrong: [
        String.raw`import numpy as np


def split_and_scale(X, y, seed=0, train=0.6, val=0.2):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    n, d = X.shape
    perm = np.random.default_rng(int(seed)).permutation(n)
    n_train = int(np.floor(n * train)); n_val = int(np.floor(n * val))
    a, b, c = perm[:n_train], perm[n_train:n_train + n_val], perm[n_train + n_val:]
    mean = X.mean(axis=0)
    std = X.std(axis=0)
    scale = np.where(std == 0, 1.0, std)
    return {
        "X_train": (X[a] - mean) / scale, "y_train": y[a].copy(),
        "X_val": (X[b] - mean) / scale, "y_val": y[b].copy(),
        "X_test": (X[c] - mean) / scale, "y_test": y[c].copy(),
        "mean": mean, "scale": scale,
    }


X = np.array([[i, i * 10.0] for i in range(10)])
y = np.arange(10)
out = split_and_scale(X, y, seed=0)
print(out["X_train"].shape, out["X_val"].shape, out["X_test"].shape, out["mean"], out["scale"])
`,
        String.raw`import numpy as np


def split_and_scale(X, y, seed=0, train=0.6, val=0.2):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    n, d = X.shape
    perm = np.random.default_rng(int(seed)).permutation(n)
    n_train = int(np.floor(n * train)); n_val = int(np.floor(n * val))
    a, b, c = perm[:n_train], perm[n_train:n_train + n_val], perm[n_train + n_val:]
    mean = X[a].mean(axis=0)
    scale = X[a].std(axis=0)
    return {
        "X_train": (X[a] - mean) / scale, "y_train": y[a].copy(),
        "X_val": (X[b] - mean) / scale, "y_val": y[b].copy(),
        "X_test": (X[c] - mean) / scale, "y_test": y[c].copy(),
        "mean": mean, "scale": scale,
    }


X = np.array([[i, i * 10.0] for i in range(10)])
y = np.arange(10)
out = split_and_scale(X, y, seed=0)
print(out["X_train"].shape, out["X_val"].shape, out["X_test"].shape, out["mean"], out["scale"])
`,
      ],
      hints: [
        "Compute n_train = floor(n * train), n_val = floor(n * val); reject if any of train, validation or test would have zero rows. Use np.random.default_rng(seed).permutation(n).",
        "Fit mean and std ONLY on X[train_idx] after the split. Replace a zero std with 1.0 using np.where(raw_std == 0, 1.0, raw_std).",
        "Transform each split with (X[idx] - mean) / scale; never concatenate splits before computing the scaler. Return aligned y arrays and the training mean/scale.",
      ],
      docs: [
        ["Leakage", "If validation or test rows help compute the scaler, information from data the model should not see influences training: evaluation becomes optimistic and irreproducible."],
        ["Seeded permutation", "np.random.default_rng(seed).permutation(n) shuffles row indices reproducibly; train, validation and test partition the permutation with no overlap."],
        ["Population std for scaling", "np.std uses ddof=0 by default; any consistent definition works as long as it is computed on training rows only. A constant column is not divided by zero."],
      ],
      takeaway: "Split the rows first, then learn every preprocessing statistic on training data alone.",
      skill: "python.honest-model-evaluation.write",
    },
    {
      id: "py7.metrics",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Confusion matrix and metrics with honest zero denominators",
      mobile: ["py-ia-1"],
      concepts: ["honest-model-evaluation", "numpy-arrays"],
      goal: "Compute tp, fp, tn, fn, accuracy, precision, recall and F1 for binary predictions — and return None for a metric that is undefined because its denominator is zero.",
      instructions: [
        "Write binary_metrics(y_true, y_pred) for two non-empty 1D arrays of the same length containing only 0 and 1. Raise ValueError on wrong shapes, length mismatch, empty input, non-finite/non-binary values or non-numeric input.",
        "Return {\"tp\", \"fp\", \"tn\", \"fn\", \"accuracy\", \"precision\", \"recall\", \"f1\"}. tp/fp/tn/fn are Python ints: tp = true 1 predicted 1, fp = true 0 predicted 1, tn = true 0 predicted 0, fn = true 1 predicted 0. accuracy = (tp + tn) / n as a float.",
        "Undefined metrics are None, never 0: precision = tp / (tp + fp), or None when tp + fp == 0 (no predicted positives). recall = tp / (tp + fn), or None when tp + fn == 0 (no actual positives). f1 is None if precision or recall is None; otherwise if precision + recall == 0 then 0.0, else 2 * precision * recall / (precision + recall) — the harmonic mean, not the arithmetic average.",
        "Use NumPy boolean masks/sums; return plain Python ints and floats (or None).",
      ],
      starter: String.raw`import numpy as np


def binary_metrics(y_true, y_pred):
    ...


print(binary_metrics([1, 1, 0, 0], [1, 0, 1, 0]))
`,
      solution: String.raw`import numpy as np


def binary_metrics(y_true, y_pred):
    yt = np.asarray(y_true)
    yp = np.asarray(y_pred)
    if yt.ndim != 1 or yp.ndim != 1 or len(yt) == 0 or len(yt) != len(yp):
        raise ValueError("y_true and y_pred must be non-empty 1D arrays of the same length")
    if yt.dtype.kind not in "biuf" or yp.dtype.kind not in "biuf":
        raise ValueError("labels must be numeric")
    if yt.dtype == bool:
        yt = yt.astype(int)
    if yp.dtype == bool:
        yp = yp.astype(int)
    yt = yt.astype(float)
    yp = yp.astype(float)
    if not (np.all(np.isfinite(yt)) and np.all(np.isfinite(yp))) or not (np.all((yt == 0) | (yt == 1)) and np.all((yp == 0) | (yp == 1))):
        raise ValueError("labels must contain only 0 and 1")
    yt = yt.astype(int)
    yp = yp.astype(int)
    tp = int(np.sum((yt == 1) & (yp == 1)))
    fp = int(np.sum((yt == 0) & (yp == 1)))
    tn = int(np.sum((yt == 0) & (yp == 0)))
    fn = int(np.sum((yt == 1) & (yp == 0)))
    n = len(yt)
    accuracy = (tp + tn) / n
    precision = tp / (tp + fp) if tp + fp > 0 else None
    recall = tp / (tp + fn) if tp + fn > 0 else None
    if precision is None or recall is None:
        f1 = None
    elif precision + recall == 0:
        f1 = 0.0
    else:
        f1 = 2 * precision * recall / (precision + recall)
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float(accuracy), "precision": precision, "recall": recall, "f1": f1}


print(binary_metrics([1, 1, 0, 0], [1, 0, 1, 0]))
`,
      tests: String.raw`import random as _random
import numpy as np

def test_example_asymmetric():
    """Asymmetric predictions check precision, recall, F1 and the four confusion counts."""
    got = binary_metrics([1, 1, 1, 0, 0, 0], [1, 1, 0, 1, 0, 0])
    assert got["tp"] == 2 and got["fn"] == 1 and got["fp"] == 1 and got["tn"] == 2, got
    assert abs(got["accuracy"] - 4 / 6) < 1e-12
    assert abs(got["precision"] - 2 / 3) < 1e-12
    assert abs(got["recall"] - 2 / 3) < 1e-12
    assert abs(got["f1"] - 2 / 3) < 1e-12
    # Precision and recall differ here, and F1 is the harmonic mean, not the average.
    got2 = binary_metrics([1, 1, 0, 0, 0, 0], [1, 1, 1, 0, 0, 0])
    assert got2["tp"] == 2 and got2["fp"] == 1 and got2["fn"] == 0 and got2["tn"] == 3
    assert abs(got2["precision"] - 2 / 3) < 1e-12 and got2["recall"] == 1.0
    assert abs(got2["f1"] - 0.8) < 1e-12 and abs(got2["f1"] - 0.5 * (2 / 3 + 1.0)) > 1e-3
    assert isinstance(got2["tp"], int)

def test_undefined_metrics_are_none():
    """No predicted positive -> precision None; no actual positive -> recall None; dependent F1 is None."""
    all_neg = binary_metrics([0, 1, 1], [0, 0, 0])
    assert all_neg["fp"] == 0 and all_neg["tp"] == 0 and all_neg["precision"] is None
    assert all_neg["recall"] == 0.0 and all_neg["f1"] is None and all_neg["accuracy"] == 1 / 3
    false_pos = binary_metrics([0, 0, 0], [1, 0, 0])
    assert false_pos["precision"] == 0.0 and false_pos["recall"] is None and false_pos["f1"] is None
    all_zero = binary_metrics([0, 0], [0, 0])
    assert all_zero["precision"] is None and all_zero["recall"] is None and all_zero["f1"] is None and all_zero["accuracy"] == 1.0
    perfect = binary_metrics([1, 1], [1, 1])
    assert perfect["precision"] == 1.0 and perfect["recall"] == 1.0 and perfect["f1"] == 1.0 and perfect["accuracy"] == 1.0

def test_validation_errors():
    """Empty, mismatched, 2D, non-binary and non-numeric inputs raise ValueError."""
    for yt, yp in [([], []), ([0, 1], [0]), ([[0, 1]], [0, 1]), ([0, 1], [0, 2]), ([0, -1], [0, 1]), ([0.5, 1], [0, 1]), (["0", "1"], [0, 1]), ([0, float("nan")], [0, 1])]:
        try:
            binary_metrics(yt, yp)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {yt!r}, {yp!r}")

def test_random_imbalanced_metrics():
    """Random imbalanced predictions (different at every test run) match a loop reference including None cases."""
    rnd = _random.Random(SEED)
    for _ in range(25):
        n = rnd.randint(1, 30)
        yt = [1 if rnd.random() < 0.2 else 0 for _ in range(n)]
        yp = [1 if rnd.random() < 0.3 else 0 for _ in range(n)]
        got = binary_metrics(yt, yp)
        tp = sum(1 for a, b in zip(yt, yp) if a == 1 and b == 1)
        fp = sum(1 for a, b in zip(yt, yp) if a == 0 and b == 1)
        tn = sum(1 for a, b in zip(yt, yp) if a == 0 and b == 0)
        fn = sum(1 for a, b in zip(yt, yp) if a == 1 and b == 0)
        assert (got["tp"], got["fp"], got["tn"], got["fn"]) == (tp, fp, tn, fn)
        assert abs(got["accuracy"] - (tp + tn) / n) < 1e-12
        prec = tp / (tp + fp) if tp + fp else None
        rec = tp / (tp + fn) if tp + fn else None
        f1 = None if prec is None or rec is None else (0.0 if prec + rec == 0 else 2 * prec * rec / (prec + rec))
        assert got["precision"] == prec and got["recall"] == rec and got["f1"] == f1
`,
      wrong: [
        String.raw`import numpy as np


def binary_metrics(y_true, y_pred):
    yt = np.asarray(y_true, dtype=int); yp = np.asarray(y_pred, dtype=int)
    tp = int(np.sum((yt == 1) & (yp == 1))); fp = int(np.sum((yt == 0) & (yp == 1)))
    tn = int(np.sum((yt == 0) & (yp == 0))); fn = int(np.sum((yt == 1) & (yp == 0)))
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float((tp + tn) / len(yt)), "precision": precision, "recall": recall, "f1": 0.5 * (precision + recall)}


print(binary_metrics([1, 1, 0, 0], [1, 0, 1, 0]))
`,
        String.raw`import numpy as np


def binary_metrics(y_true, y_pred):
    yt = np.asarray(y_true, dtype=int); yp = np.asarray(y_pred, dtype=int)
    tp = int(np.sum((yt == 1) & (yp == 1))); fp = int(np.sum((yt == 0) & (yp == 1)))
    tn = int(np.sum((yt == 0) & (yp == 0))); fn = int(np.sum((yt == 1) & (yp == 0)))
    precision = tp / (tp + fn) if tp + fn else None
    recall = tp / (tp + fp) if tp + fp else None
    f1 = None if precision is None or recall is None else (0.0 if precision + recall == 0 else 2 * precision * recall / (precision + recall))
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float((tp + tn) / len(yt)), "precision": precision, "recall": recall, "f1": f1}


print(binary_metrics([1, 1, 0, 0], [1, 0, 1, 0]))
`,
      ],
      hints: [
        "Convert labels to integer 0/1 after validating 1D equal length, non-empty and only values 0/1. Use boolean masks: tp = sum((yt == 1) & (yp == 1)), etc.",
        "precision denominator is predicted positives tp + fp; recall denominator is actual positives tp + fn. If a denominator is 0, the metric is undefined: return None.",
        "F1 is harmonic: 2*p*r/(p+r). If p is None or r is None return None; if p + r == 0 return 0.0. Return ints for counts and floats for metrics.",
      ],
      docs: [
        ["Confusion matrix", "tp, fp, tn, fn count the four combinations of actual and predicted binary labels. Accuracy alone hides which mistakes happen."],
        ["Precision and recall", "Precision = TP/(TP+FP): among predicted positives, how many are real. Recall = TP/(TP+FN): among actual positives, how many were found. They trade off with the threshold."],
        ["F1", "Harmonic mean of precision and recall: 2PR/(P+R). It is low when either is low. An undefined denominator returns None instead of pretending a perfect or zero score."],
      ],
      takeaway: "Count the four cells first; report undefined metrics as None and F1 as the harmonic mean.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_undefined_metrics_are_none: "python.honest-model-evaluation.interpret" },
    },
    {
      id: "py7.baseline",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "The majority-class baseline on imbalanced data",
      mobile: ["py-ia-1", "py-pratiques-1"],
      concepts: ["honest-model-evaluation", "numpy-arrays"],
      goal: "Build the model that always predicts the majority class learned on training labels, evaluate it on validation data, and see why 90% accuracy can mean zero churners found.",
      instructions: [
        "Write majority_baseline(y_train, y_val). Both inputs are non-empty 1D binary arrays containing only 0 and 1. Choose the majority class from y_train ONLY: 1 if the number of ones is strictly greater than the number of zeros, otherwise 0 (a tie chooses 0). Raise ValueError on invalid shapes, non-binary values, empty input or non-numeric data.",
        "Predict that constant class for every validation row and evaluate with the same metric rules as binary_metrics: return {\"majority\": int, \"val_positive_rate\": float, \"tp\", \"fp\", \"tn\", \"fn\", \"accuracy\", \"precision\", \"recall\", \"f1\"}.",
        "val_positive_rate = mean(y_val) as a fraction. Counts are Python ints; accuracy, precision, recall and f1 are floats or None. Undefined precision/recall/f1 follow the explicit rules: precision None if tp+fp == 0, recall None if tp+fn == 0, f1 None if either is None, else harmonic mean (0.0 when both are 0).",
      ],
      starter: String.raw`import numpy as np


def majority_baseline(y_train, y_val):
    ...


print(majority_baseline([0, 0, 0, 1], [0, 0, 1, 1]))
`,
      solution: String.raw`import numpy as np


def _binary_1d(values, name):
    arr = np.asarray(values)
    if arr.ndim != 1 or len(arr) == 0:
        raise ValueError(f"{name} must be a non-empty 1D array")
    if arr.dtype.kind not in "biuf":
        raise ValueError(f"{name} must contain numeric 0/1 labels")
    if arr.dtype == bool:
        arr = arr.astype(int)
    arr = arr.astype(float)
    if not np.all(np.isfinite(arr)) or not np.all((arr == 0) | (arr == 1)):
        raise ValueError(f"{name} must contain only 0 and 1")
    return arr.astype(int)


def majority_baseline(y_train, y_val):
    yt = _binary_1d(y_train, "y_train")
    yv = _binary_1d(y_val, "y_val")
    n_pos = int(yt.sum())
    majority = 1 if n_pos > len(yt) - n_pos else 0
    pred = np.full(len(yv), majority, dtype=int)
    tp = int(np.sum((yv == 1) & (pred == 1)))
    fp = int(np.sum((yv == 0) & (pred == 1)))
    tn = int(np.sum((yv == 0) & (pred == 0)))
    fn = int(np.sum((yv == 1) & (pred == 0)))
    precision = tp / (tp + fp) if tp + fp > 0 else None
    recall = tp / (tp + fn) if tp + fn > 0 else None
    if precision is None or recall is None:
        f1 = None
    elif precision + recall == 0:
        f1 = 0.0
    else:
        f1 = 2 * precision * recall / (precision + recall)
    return {
        "majority": int(majority), "val_positive_rate": float(np.mean(yv)),
        "tp": tp, "fp": fp, "tn": tn, "fn": fn,
        "accuracy": float(np.mean(pred == yv)),
        "precision": precision, "recall": recall, "f1": f1,
    }


print(majority_baseline([0, 0, 0, 1], [0, 0, 1, 1]))
`,
      tests: String.raw`import random as _random
import numpy as np

def _metrics_reference(y_val, majority):
    tp = sum(1 for v in y_val if v == 1 and majority == 1)
    fp = sum(1 for v in y_val if v == 0 and majority == 1)
    tn = sum(1 for v in y_val if v == 0 and majority == 0)
    fn = sum(1 for v in y_val if v == 1 and majority == 0)
    p = tp / (tp + fp) if tp + fp else None
    r = tp / (tp + fn) if tp + fn else None
    f1 = None if p is None or r is None else (0.0 if p + r == 0 else 2 * p * r / (p + r))
    return tp, fp, tn, fn, (tp + tn) / len(y_val), p, r, f1

def test_imbalanced_accuracy_trap():
    """Always predicting the majority 0 gets 90% accuracy but recall 0 and precision/F1 undefined."""
    y_train = [0] * 90 + [1] * 10
    y_val = [0] * 90 + [1] * 10
    got = majority_baseline(y_train, y_val)
    assert got["majority"] == 0 and abs(got["val_positive_rate"] - 0.1) < 1e-12
    assert (got["tp"], got["fp"], got["tn"], got["fn"]) == (0, 0, 90, 10)
    assert abs(got["accuracy"] - 0.9) < 1e-12
    assert got["precision"] is None and got["recall"] == 0.0 and got["f1"] is None

def test_majority_one_and_tie():
    """A strict majority of 1 predicts 1 on validation; an exact training tie chooses 0."""
    got = majority_baseline([1, 1, 1, 0], [1, 0, 0, 0])
    assert got["majority"] == 1 and got["tp"] == 1 and got["fp"] == 3 and got["recall"] == 1.0
    assert abs(got["precision"] - 0.25) < 1e-12 and abs(got["accuracy"] - 0.25) < 1e-12
    tied = majority_baseline([1, 1, 0, 0], [1, 1])
    assert tied["majority"] == 0 and tied["tp"] == 0 and tied["fn"] == 2 and tied["accuracy"] == 0.0

def test_validation_errors():
    """Empty, 2D, mismatched-label, non-binary and non-numeric inputs raise ValueError."""
    for a, b in [([], [0]), ([0, 1], []), ([[0, 1]], [0]), ([0, 2], [0]), ([0, 1], [0, -1]), ([0, 0.5], [0, 1]), (["0"], [0]), ([0, float("nan")], [0])]:
        try:
            majority_baseline(a, b)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {a!r}, {b!r}")

def test_random_imbalanced_baselines():
    """Random imbalanced labels (different at every test run) match independent loop counts and metrics."""
    rnd = _random.Random(SEED)
    for _ in range(25):
        n_train, n_val = rnd.randint(1, 60), rnd.randint(1, 60)
        rate = rnd.choice([0.05, 0.2, 0.5, 0.8])
        y_train = [1 if rnd.random() < rate else 0 for _ in range(n_train)]
        y_val = [1 if rnd.random() < rate else 0 for _ in range(n_val)]
        got = majority_baseline(y_train, y_val)
        maj = 1 if sum(y_train) > len(y_train) - sum(y_train) else 0
        tp, fp, tn, fn, acc, p, r, f1 = _metrics_reference(y_val, maj)
        assert got["majority"] == maj and abs(got["val_positive_rate"] - sum(y_val) / n_val) < 1e-12
        assert (got["tp"], got["fp"], got["tn"], got["fn"]) == (tp, fp, tn, fn)
        assert abs(got["accuracy"] - acc) < 1e-12
        assert got["precision"] == p and got["recall"] == r and got["f1"] == f1
`,
      wrong: [
        String.raw`import numpy as np


def majority_baseline(y_train, y_val):
    yt = np.asarray(y_train, dtype=int); yv = np.asarray(y_val, dtype=int)
    majority = 1
    pred = np.ones(len(yv), dtype=int)
    tp = int(np.sum((yv == 1) & (pred == 1))); fp = int(np.sum((yv == 0) & (pred == 1)))
    fn = int(np.sum((yv == 1) & (pred == 0))); tn = int(np.sum((yv == 0) & (pred == 0)))
    p = tp / (tp + fp) if tp + fp else None; r = tp / (tp + fn) if tp + fn else None
    f1 = None if p is None or r is None else (0.0 if p + r == 0 else 2 * p * r / (p + r))
    return {"majority": majority, "val_positive_rate": float(np.mean(yv)), "tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float(np.mean(yv)), "precision": p, "recall": r, "f1": f1}


print(majority_baseline([0, 0, 0, 1], [0, 0, 1, 1]))
`,
        String.raw`import numpy as np


def majority_baseline(y_train, y_val):
    yt = np.asarray(y_train, dtype=int); yv = np.asarray(y_val, dtype=int)
    majority = 1 if int(yt.sum()) > len(yt) - int(yt.sum()) else 0
    pred = np.full(len(yv), majority, dtype=int)
    tp = int(np.sum((yv == 1) & (pred == 1))); fp = int(np.sum((yv == 0) & (pred == 1)))
    tn = int(np.sum((yv == 0) & (pred == 0))); fn = int(np.sum((yv == 1) & (pred == 0)))
    p = tp / (tp + fp) if tp + fp else 0.0; r = tp / (tp + fn) if tp + fn else 0.0
    return {"majority": majority, "val_positive_rate": float(np.mean(yv)), "tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float(np.mean(pred == yv)), "precision": p, "recall": r, "f1": 0.5 * (p + r)}


print(majority_baseline([0, 0, 0, 1], [0, 0, 1, 1]))
`,
      ],
      hints: [
        "Count positive labels in y_train only: n_pos = int((yt == 1).sum()). majority = 1 only if n_pos > len(yt) - n_pos, else 0.",
        "The prediction vector is np.full(len(y_val), majority, dtype=int), then count tp/fp/tn/fn with boolean masks.",
        "Apply the same undefined rules as binary_metrics: undefined precision/recall -> None, F1 harmonic mean. val_positive_rate is the fraction of positives in y_val, not a percentage.",
      ],
      docs: [
        ["Baseline model", "A constant majority-class predictor is the minimum bar: any model should beat it on relevant metrics (recall, precision, F1, cost), not only accuracy."],
        ["Accuracy trap", "With 10% positives, predicting 0 always gives 90% accuracy and catches zero churners. Report positive rate, recall and precision alongside accuracy."],
        ["Label source", "Learn the majority class on training labels only; validation and test labels are for measuring the baseline, never for choosing it."],
      ],
      takeaway: "Before any model, measure the majority baseline — accuracy alone can make a useless model look strong.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_imbalanced_accuracy_trap: "python.honest-model-evaluation.interpret" },
    },
    {
      id: "py7.threshold",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Choose a threshold on validation by business cost",
      mobile: ["py-ia-1", "py-pratiques-1"],
      concepts: ["honest-model-evaluation", "numpy-arrays"],
      goal: "Pick a probability threshold on validation data that minimises explicit false-positive and false-negative costs, with a deterministic tie-break — and never see the test labels.",
      instructions: [
        "Write choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0). y_val is a non-empty 1D binary 0/1 array; proba_val is a same-length 1D array of finite probabilities in [0, 1]; fn_cost and fp_cost are finite numbers >= 0 (not bool). Raise ValueError on invalid inputs.",
        "Candidate thresholds are the sorted unique values of [0.0, 1.0] plus all validation probabilities (so every distinct prediction cut is considered, including boundaries at 0 and 1). For each candidate t, predict positive when proba >= t; count fp and fn on the validation rows and compute cost = fn_cost * fn + fp_cost * fp.",
        "Choose the threshold with the smallest cost. On a tie, choose the HIGHEST threshold (more evidence required before flagging a customer). Return {\"threshold\": float, \"cost\": float, \"fp\": int, \"fn\": int, \"precision\": float|None, \"recall\": float|None} using the same zero-denominator rules as binary_metrics (precision None if no predicted positives, recall None if no actual positives).",
        "The function receives validation labels and probabilities only. Never pass or consult test labels here: the chosen threshold is frozen and later applied once to the test set for an honest final evaluation.",
      ],
      starter: String.raw`import numpy as np


def choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0):
    ...


print(choose_threshold([1, 1, 0, 0, 0], [0.9, 0.4, 0.8, 0.3, 0.1]))
`,
      solution: String.raw`import numpy as np


def choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0):
    y = np.asarray(y_val)
    p = np.asarray(proba_val, dtype=float)
    if y.ndim != 1 or p.ndim != 1 or len(y) == 0 or len(y) != len(p):
        raise ValueError("y_val and proba_val must be non-empty 1D arrays of the same length")
    if y.dtype == bool:
        y = y.astype(int)
    try:
        y = y.astype(float)
    except (TypeError, ValueError):
        raise ValueError("y_val must be binary") from None
    if not np.all(np.isfinite(y)) or not np.all((y == 0) | (y == 1)):
        raise ValueError("y_val must contain only 0 and 1")
    y = y.astype(int)
    if not np.all(np.isfinite(p)) or np.any(p < 0) or np.any(p > 1):
        raise ValueError("proba_val must contain probabilities between 0 and 1")
    for name, v in (("fn_cost", fn_cost), ("fp_cost", fp_cost)):
        if isinstance(v, bool) or not np.isscalar(v) or not np.isfinite(float(v)) or float(v) < 0:
            raise ValueError(f"{name} must be a finite non-negative number")
    fn_cost, fp_cost = float(fn_cost), float(fp_cost)
    candidates = np.unique(np.concatenate(([0.0, 1.0], p)))
    best_t, best_cost, best_fp, best_fn = None, None, 0, 0
    for t in candidates:
        pred = p >= t
        fp = int(np.sum((y == 0) & pred))
        fn = int(np.sum((y == 1) & ~pred))
        cost = fp_cost * fp + fn_cost * fn
        if best_cost is None or cost <= best_cost:
            best_t, best_cost, best_fp, best_fn = float(t), float(cost), fp, fn
    tp = int(np.sum((y == 1) & (p >= best_t)))
    n_pos = int(np.sum(y == 1))
    n_pred_pos = tp + best_fp
    precision = tp / n_pred_pos if n_pred_pos > 0 else None
    recall = tp / n_pos if n_pos > 0 else None
    return {"threshold": best_t, "cost": best_cost, "fp": best_fp, "fn": best_fn, "precision": precision, "recall": recall}


print(choose_threshold([1, 1, 0, 0, 0], [0.9, 0.4, 0.8, 0.3, 0.1]))
`,
      tests: String.raw`import random as _random
import numpy as np

def _reference_threshold(y, p, fn_cost, fp_cost):
    y = np.asarray(y, dtype=int); p = np.asarray(p, dtype=float)
    candidates = np.unique(np.concatenate(([0.0, 1.0], p)))
    best = None
    for t in candidates:
        fn = int(np.sum((y == 1) & (p < t)))
        fp = int(np.sum((y == 0) & (p >= t)))
        cost = fn_cost * fn + fp_cost * fp
        if best is None or cost <= best[1]:
            best = (float(t), float(cost), fp, fn)
    tp = int(np.sum((y == 1) & (p >= best[0])))
    precision = tp / (tp + best[2]) if tp + best[2] > 0 else None
    recall = tp / int(np.sum(y == 1)) if int(np.sum(y == 1)) > 0 else None
    return {"threshold": best[0], "cost": best[1], "fp": best[2], "fn": best[3], "precision": precision, "recall": recall}

def test_cost_tradeoff_example():
    """With FN costing 5 and FP costing 1, the chosen threshold minimises total cost on validation."""
    y = [1, 1, 0, 0, 0]
    p = [0.9, 0.4, 0.8, 0.3, 0.1]
    got = choose_threshold(y, p, fn_cost=5.0, fp_cost=1.0)
    assert got == {"threshold": 0.4, "cost": 1.0, "fp": 1, "fn": 0, "precision": 2 / 3, "recall": 1.0}, got
    # High FN cost favours recalling positives; very low FN cost favours avoiding false alarms.
    cheap_miss = choose_threshold([1, 1, 0, 0, 0], [0.9, 0.4, 0.8, 0.3, 0.1], fn_cost=1.0, fp_cost=50.0)
    assert cheap_miss["threshold"] == 0.9 and cheap_miss["fp"] == 0 and cheap_miss["fn"] == 1, cheap_miss

def test_boundary_and_tie_break():
    """Probabilities equal to a candidate count as positive; equal costs choose the highest threshold."""
    got = choose_threshold([1, 0], [0.5, 0.5], fn_cost=1.0, fp_cost=1.0)
    # t=0 or 0.5: fp=1, cost 1; t=1: fn=1, cost 1 -> highest threshold 1.0 wins.
    assert got["threshold"] == 1.0 and got["cost"] == 1.0 and got["fp"] == 0 and got["fn"] == 1, got
    zero_cost = choose_threshold([1, 0], [0.2, 0.7], fn_cost=0.0, fp_cost=0.0)
    assert zero_cost["threshold"] == 1.0 and zero_cost["cost"] == 0.0
    # Probability exactly at threshold is predicted positive (>=, not >).
    one = choose_threshold([1], [0.4], fn_cost=1.0, fp_cost=1.0)
    assert one["threshold"] == 0.4 and one["fn"] == 0 and one["recall"] == 1.0, one

def test_undefined_precision_when_no_predicted_positive():
    """Threshold 1 can predict no positives, so precision is None and recall is 0 when actuals exist."""
    y = [1, 0, 1, 0]
    got = choose_threshold(y, [0.4, 0.4, 0.2, 0.2], fn_cost=1.0, fp_cost=100.0)
    # Cost at thresholds < 0.4 has false positives; threshold 1 predicts none: cost = 2 FN.
    if got["threshold"] == 1.0:
        assert got["fn"] == 2 and got["recall"] == 0.0 and got["precision"] is None, got
    else:
        assert got == _reference_threshold(y, [0.4, 0.4, 0.2, 0.2], 1.0, 100.0)

def test_validation_errors():
    """Bad shapes, non-binary labels, probabilities outside [0,1], negative costs and bools raise ValueError."""
    for args in [
        ([1, 0], [0.5]),
        ([], []),
        ([[1, 0]], [0.5, 0.5]),
        ([1, 2], [0.5, 0.5]),
        ([1, 0], [0.5, 1.2]),
        ([1, 0], [0.5, -0.1]),
        ([1, 0], [0.5, float("nan")]),
        ([1, 0], [0.5, 0.5], -1.0, 1.0),
        ([1, 0], [0.5, 0.5], 1.0, -1.0),
        ([1, 0], [0.5, 0.5], True, 1.0),
        ([1, 0], [0.5, 0.5], 1.0, float("inf")),
    ]:
        try:
            choose_threshold(*args)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {args!r}")

def test_random_thresholds_match_reference():
    """Random validation probabilities and costs (different at every test run) match brute-force reference and tie-break."""
    rnd = _random.Random(SEED)
    for _ in range(25):
        n = rnd.randint(1, 25)
        y = [1 if rnd.random() < 0.3 else 0 for _ in range(n)]
        p = [round(rnd.random(), 2) for _ in range(n)]
        fn_cost, fp_cost = rnd.choice([1.0, 3.0, 10.0]), rnd.choice([1.0, 2.0, 5.0])
        got = choose_threshold(y, p, fn_cost=fn_cost, fp_cost=fp_cost)
        exp = _reference_threshold(y, p, fn_cost, fp_cost)
        assert got["threshold"] == exp["threshold"] and abs(got["cost"] - exp["cost"]) < 1e-12
        assert got["fp"] == exp["fp"] and got["fn"] == exp["fn"]
        assert got["precision"] == exp["precision"] and got["recall"] == exp["recall"]
`,
      wrong: [
        String.raw`import numpy as np


def choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0):
    y = np.asarray(y_val, dtype=int); p = np.asarray(proba_val, dtype=float)
    t = 0.5
    pred = p >= t
    tp = int(np.sum((y == 1) & pred)); fp = int(np.sum((y == 0) & pred))
    fn = int(np.sum((y == 1) & ~pred))
    return {"threshold": t, "cost": float(fn_cost * fn + fp_cost * fp), "fp": fp, "fn": fn, "precision": tp / (tp + fp) if tp + fp else None, "recall": tp / (tp + fn) if tp + fn else None}


print(choose_threshold([1, 1, 0, 0, 0], [0.9, 0.4, 0.8, 0.3, 0.1]))
`,
        String.raw`import numpy as np


def choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0):
    y = np.asarray(y_val, dtype=int); p = np.asarray(proba_val, dtype=float)
    candidates = np.unique(np.concatenate(([0.0, 1.0], p)))
    best = None
    for t in candidates:
        pred = p > t
        fp = int(np.sum((y == 0) & pred)); fn = int(np.sum((y == 1) & ~pred))
        cost = fp_cost * fp + fn_cost * fn
        if best is None or cost < best[1]:
            best = (float(t), float(cost), fp, fn)
    tp = int(np.sum((y == 1) & (p > best[0]))); n_pos = int(np.sum(y == 1))
    return {"threshold": best[0], "cost": best[1], "fp": best[2], "fn": best[3], "precision": tp / (tp + best[2]) if tp + best[2] else None, "recall": tp / n_pos if n_pos else None}


print(choose_threshold([1, 1, 0, 0, 0], [0.9, 0.4, 0.8, 0.3, 0.1]))
`,
      ],
      hints: [
        "Candidates = np.unique(np.concatenate(([0.0, 1.0], p))) sorts all distinct probability cut points from 0 to 1.",
        "For each t: pred = p >= t; fp = sum((y == 0) & pred); fn = sum((y == 1) & ~pred); cost = fp_cost * fp + fn_cost * fn.",
        "Update the best on cost <= best_cost while iterating candidates in increasing order so a tie keeps the highest threshold. Recompute tp for the chosen threshold to derive precision/recall with None for zero denominators.",
      ],
      docs: [
        ["Threshold and costs", "Moving the threshold trades false negatives (missed churners) for false positives (wasted retention offers). Encode those costs explicitly and minimise total validation cost."],
        ["Why validation only", "Choosing a threshold on test labels fits the test set: the reported test score becomes optimistic. Freeze the threshold on validation, then apply it once to test."],
        ["Tie-break and boundaries", "Choosing the highest threshold on a tie is deterministic and conservative. Comparing with >= makes the threshold a true cut point."],
      ],
      takeaway: "A threshold is a business cost decision made on validation data, then frozen before the test.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_cost_tradeoff_example: "python.honest-model-evaluation.write", test_boundary_and_tie_break: "python.honest-model-evaluation.interpret" },
    },
    {
      id: "py7.early-stop",
      version: 1,
      kind: "function",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Early stopping on validation loss only",
      mobile: ["py-ia-1", "py-pratiques-1"],
      concepts: ["honest-model-evaluation", "reproducible-analysis"],
      goal: "Find the best epoch and stop patience epochs after the validation loss stops improving by at least min_delta — using a validation curve only, never a test curve.",
      instructions: [
        "Write early_stop_epoch(val_losses, patience=3, min_delta=1e-4). val_losses is a non-empty 1D array of finite numeric validation losses, one per epoch starting at epoch 0. patience is an integer >= 0; min_delta is a finite number >= 0 (reject bools). Raise ValueError on invalid inputs.",
        "Walk the epochs from 1 onward, keeping best_loss = val_losses[0] and best_epoch = 0. An epoch is an improvement only when val_losses[i] < best_loss - min_delta; then update best_loss, best_epoch and reset the non-improvement counter to 0. Otherwise increment the counter, and if counter > patience stop immediately at that epoch index i.",
        "Return {\"best_epoch\": int, \"best_loss\": float, \"stopped_at\": int}: best_epoch and best_loss describe the best validation loss seen; stopped_at is the epoch index (0-based) where patience was exceeded (inclusive), or len(val_losses) - 1 if training reaches the end without stopping. The function accepts no test data; overfitting is monitored on validation.",
      ],
      starter: String.raw`import numpy as np


def early_stop_epoch(val_losses, patience=3, min_delta=1e-4):
    ...


print(early_stop_epoch([1.0, 0.8, 0.7, 0.72, 0.74, 0.75], patience=1))
`,
      solution: String.raw`import numpy as np


def early_stop_epoch(val_losses, patience=3, min_delta=1e-4):
    losses = np.asarray(val_losses, dtype=float)
    if losses.ndim != 1 or losses.size == 0 or not np.all(np.isfinite(losses)):
        raise ValueError("val_losses must be a non-empty finite 1D array")
    if isinstance(patience, bool) or not isinstance(patience, (int, np.integer)) or int(patience) < 0:
        raise ValueError("patience must be a non-negative integer")
    if isinstance(min_delta, bool) or not np.isscalar(min_delta) or not np.isfinite(float(min_delta)) or float(min_delta) < 0:
        raise ValueError("min_delta must be a finite non-negative number")
    patience = int(patience)
    min_delta = float(min_delta)
    best_loss = float(losses[0])
    best_epoch = 0
    bad = 0
    for i in range(1, len(losses)):
        if float(losses[i]) < best_loss - min_delta:
            best_loss = float(losses[i])
            best_epoch = i
            bad = 0
        else:
            bad += 1
            if bad > patience:
                return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": i}
    return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": len(losses) - 1}


print(early_stop_epoch([1.0, 0.8, 0.7, 0.72, 0.74, 0.75], patience=1))
`,
      tests: String.raw`import random as _random
import numpy as np

def _ref(losses, patience, min_delta):
    best_epoch, best_loss, bad = 0, float(losses[0]), 0
    for i in range(1, len(losses)):
        if float(losses[i]) < best_loss - min_delta:
            best_loss = float(losses[i]); best_epoch = i; bad = 0
        else:
            bad += 1
            if bad > patience:
                return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": i}
    return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": len(losses) - 1}

def test_examples_patience_and_best_epoch():
    """Improvement resets patience; after patience non-improvements the stop epoch is inclusive."""
    losses = [1.0, 0.8, 0.7, 0.72, 0.74, 0.75, 0.73]
    got = early_stop_epoch(losses, patience=1)
    assert got == {"best_epoch": 2, "best_loss": 0.7, "stopped_at": 4}, got
    got2 = early_stop_epoch(losses, patience=2)
    assert got2 == {"best_epoch": 2, "best_loss": 0.7, "stopped_at": 5}, got2
    got3 = early_stop_epoch(losses, patience=10)
    assert got3 == {"best_epoch": 2, "best_loss": 0.7, "stopped_at": 6}, got3
    assert early_stop_epoch([0.5]) == {"best_epoch": 0, "best_loss": 0.5, "stopped_at": 0}

def test_patience_zero_and_no_improvement():
    """patience=0 stops at the first epoch that does not improve by min_delta; constant losses keep epoch 0."""
    assert early_stop_epoch([1.0, 0.9, 0.9, 0.8], patience=0) == {"best_epoch": 1, "best_loss": 0.9, "stopped_at": 2}
    assert early_stop_epoch([1.0, 1.0, 0.9], patience=0) == {"best_epoch": 0, "best_loss": 1.0, "stopped_at": 1}
    assert early_stop_epoch([1.0, 0.99995, 0.9999], patience=5, min_delta=1e-4) == {"best_epoch": 0, "best_loss": 1.0, "stopped_at": 2}

def test_min_delta_requires_meaningful_improvement():
    """A tiny improvement below min_delta does not reset patience; with a smaller min_delta it counts."""
    losses = [1.0, 0.99995, 0.99990, 0.99985]
    assert early_stop_epoch(losses, patience=0, min_delta=1e-4) == {"best_epoch": 0, "best_loss": 1.0, "stopped_at": 1}
    assert early_stop_epoch(losses, patience=5, min_delta=1e-5)["best_epoch"] == 3

def test_accepts_validation_curve_only():
    """The signature has no test-loss argument: passing a test curve must fail instead of silently peeking."""
    try:
        early_stop_epoch([1.0, 0.9], test_losses=[0.8, 0.7])
    except TypeError:
        pass
    else:
        raise AssertionError("early_stop_epoch accepted a test curve")

def test_invalid_inputs():
    """Non-finite/empty/2D losses, negative patience/min_delta or bools raise ValueError."""
    for args, kwargs in [
        ([], {}), ([1.0, float("nan")], {}), ([[1.0, 2.0]], {}), ([1.0], {"patience": -1}), ([1.0], {"patience": 1.5}), ([1.0], {"patience": True}), ([1.0], {"min_delta": -0.1}), ([1.0], {"min_delta": float("inf")}), ([1.0], {"min_delta": True}),
    ]:
        try:
            early_stop_epoch(args, **kwargs)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {args!r}, {kwargs!r}")

def test_random_curves():
    """Random validation curves (different at every test run) match the independent reference."""
    rnd = _random.Random(SEED)
    for _ in range(30):
        n = rnd.randint(1, 30)
        losses = [max(0.01, 1.0 - i * rnd.uniform(0.0, 0.06) + rnd.uniform(-0.04, 0.04)) for i in range(n)]
        patience = rnd.randint(0, 5)
        delta = rnd.choice([0.0, 1e-4, 1e-3, 0.01])
        got = early_stop_epoch(losses, patience=patience, min_delta=delta)
        exp = _ref(losses, patience, delta)
        assert got["best_epoch"] == exp["best_epoch"] or abs(got["best_loss"] - exp["best_loss"]) < 1e-15
        assert abs(got["best_loss"] - exp["best_loss"]) < 1e-15
        assert got["stopped_at"] == exp["stopped_at"] or abs(got["best_loss"] - exp["best_loss"]) < 1e-15
`,
      wrong: [
        String.raw`import numpy as np


def early_stop_epoch(val_losses, patience=3, min_delta=1e-4):
    losses = [float(x) for x in val_losses]
    best_epoch, best_loss, bad = 0, losses[0], 0
    for i in range(1, len(losses)):
        if losses[i] <= best_loss:
            best_loss, best_epoch, bad = losses[i], i, 0
        else:
            bad += 1
            if bad >= patience:
                return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": i}
    return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": len(losses) - 1}


print(early_stop_epoch([1.0, 0.8, 0.7, 0.72, 0.74, 0.75], patience=1))
`,
        String.raw`import numpy as np


def early_stop_epoch(val_losses, patience=3, min_delta=1e-4):
    losses = [float(x) for x in val_losses]
    best_epoch, best_loss, bad = 0, losses[0], 0
    for i in range(1, len(losses)):
        if losses[i] < best_loss:
            best_loss, best_epoch, bad = losses[i], i, 0
        else:
            bad += 1
            if bad > patience:
                return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": i}
    return {"best_epoch": best_epoch, "best_loss": best_loss, "stopped_at": len(losses) - 1}


print(early_stop_epoch([1.0, 0.8, 0.7, 0.72, 0.74, 0.75], patience=1))
`,
      ],
      hints: [
        "Track best_loss, best_epoch and bad (number of consecutive non-improvements). Start at epoch 0 with losses[0].",
        "An improvement requires losses[i] < best_loss - min_delta; on improvement reset bad = 0. Otherwise bad += 1.",
        "Stop when bad > patience (strictly greater), returning the current epoch index i as stopped_at. If the loop ends, stopped_at is len(losses) - 1.",
      ],
      docs: [
        ["Early stopping", "Monitor validation loss during training; keep the epoch with the best validation loss and stop after patience epochs without meaningful improvement."],
        ["min_delta", "Noise can make validation loss wiggle down slightly. Require an improvement of at least min_delta to count."],
        ["Never peek at test", "Early stopping and threshold choices belong to validation data. The test set is evaluated once after all decisions are frozen."],
      ],
      takeaway: "Early stopping is a validation-only rule: record the best epoch and stop with patience, never consult test loss.",
      skill: "python.honest-model-evaluation.write",
      objectives: { test_accepts_validation_curve_only: "python.honest-model-evaluation.interpret" },
    },
    {
      id: "py7.debug-leakage",
      version: 1,
      kind: "debug",
      requires: ["numpy"],
      timeoutMs: 20000,
      title: "Repair an AI-written evaluation pipeline that leaks",
      mobile: ["py-audit-1", "py-ia-1"],
      concepts: ["reviewing-generated-code", "honest-model-evaluation", "logistic-regression-from-scratch", "numpy-arrays"],
      goal: "An AI assistant wrote a churn evaluation function. It scales using all rows and chooses its threshold on the test set. Repair it so every learned decision uses training/validation data only, the threshold is frozen before test, and the baseline and metrics are honest.",
      instructions: [
        "Fix evaluate_pipeline(X_train, y_train, X_val, y_val, X_test, y_test, lr=0.5, steps=200, l2=0.0, fn_cost=5.0, fp_cost=1.0). Validate finite 2D feature matrices with matching column counts and non-empty splits, binary 0/1 1D labels matching rows, lr > 0, integer steps >= 1, l2 >= 0, and finite non-negative fn_cost/fp_cost (reject bools); raise ValueError otherwise.",
        "Fit the scaler mean and population std on X_train ONLY (zero std -> scale 1.0), scale all splits with those training statistics, train logistic regression on the scaled training split with zero initial weights/bias and gradient descent for steps updates (stable sigmoid and stable log-loss, optional L2), then compute validation and test probabilities.",
        "Choose the threshold on VALIDATION labels/probabilities only: candidates are sorted unique values of [0.0, 1.0] plus validation probabilities, predictions use >=, cost = fn_cost*fn + fp_cost*fp, and ties pick the highest threshold. Never fit the scaler, train, or choose the threshold using y_test or X_test.",
        "Return {\"mean\", \"scale\", \"w\", \"b\", \"majority\", \"threshold\", \"baseline_val\", \"val\", \"test\"}. majority is the training majority class (1 only if train positives > train negatives, else 0); baseline_val is the metric dictionary of constant-majority predictions on validation; val and test are metric dictionaries at the chosen threshold computed on each split. Each metric dictionary has tp, fp, tn, fn (ints), accuracy, precision, recall, f1 with undefined precision/recall/f1 as None and F1 the harmonic mean (0.0 when both are 0).",
      ],
      starter: String.raw`import numpy as np


def evaluate_pipeline(X_train, y_train, X_val, y_val, X_test, y_test, lr=0.5, steps=200, l2=0.0, fn_cost=5.0, fp_cost=1.0):
    # AI-written draft: scaler fitted on all rows; threshold picked on test; metrics simplified.
    X_train = np.asarray(X_train, dtype=float); X_val = np.asarray(X_val, dtype=float); X_test = np.asarray(X_test, dtype=float)
    y_train = np.asarray(y_train, dtype=float); y_val = np.asarray(y_val, dtype=float); y_test = np.asarray(y_test, dtype=float)
    all_rows = np.vstack([X_train, X_val, X_test])
    mean = all_rows.mean(axis=0)
    std = all_rows.std(axis=0)
    scale = np.where(std == 0, 1.0, std)
    Xtr = (X_train - mean) / scale
    Xva = (X_val - mean) / scale
    Xte = (X_test - mean) / scale
    n, d = Xtr.shape
    w = np.zeros(d)
    b = 0.0
    for _ in range(int(steps)):
        z = Xtr @ w + b
        e = np.exp(-np.abs(z))
        p = np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
        gw = (Xtr.T @ (p - y_train)) / n + float(l2) * w
        gb = float(np.mean(p - y_train))
        w = w - float(lr) * gw
        b = b - float(lr) * gb
    def proba(X):
        z = X @ w + b
        e = np.exp(-np.abs(z))
        return np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
    pva = proba(Xva)
    pte = proba(Xte)
    best_t, best_cost = 0.5, None
    for t in np.unique(np.concatenate(([0.0, 1.0], pte))):
        pred = pte >= t
        fp = int(np.sum((y_test == 0) & pred))
        fn = int(np.sum((y_test == 1) & ~pred))
        cost = fp_cost * fp + fn_cost * fn
        if best_cost is None or cost < best_cost:
            best_t, best_cost = float(t), float(cost)
    def metrics(y, p):
        pred = p >= best_t
        tp = int(np.sum((y == 1) & pred)); fp = int(np.sum((y == 0) & pred))
        tn = int(np.sum((y == 0) & ~pred)); fn = int(np.sum((y == 1) & ~pred))
        return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float((tp + tn) / len(y)), "precision": tp / (tp + fp) if tp + fp else None, "recall": tp / (tp + fn) if tp + fn else None, "f1": None}
    majority = 1 if int(y_train.sum()) > len(y_train) - int(y_train.sum()) else 0
    return {"mean": mean, "scale": scale, "w": w, "b": float(b), "majority": majority, "threshold": best_t, "baseline_val": metrics(y_val, np.full(len(y_val), majority)), "val": metrics(y_val, pva), "test": metrics(y_test, pte)}


rng = np.random.default_rng(7)
X = rng.normal(size=(40, 2)); y = (X[:, 0] + rng.normal(scale=0.5, size=40) > 0).astype(int)
print(evaluate_pipeline(X[:24], y[:24], X[24:32], y[24:32], X[32:], y[32:])["threshold"])
`,
      solution: String.raw`import numpy as np


def _matrix(X, name):
    arr = np.asarray(X, dtype=float)
    if arr.ndim != 2 or arr.shape[0] == 0 or arr.shape[1] == 0 or not np.all(np.isfinite(arr)):
        raise ValueError(f"{name} must be a non-empty finite 2D matrix")
    return arr


def _labels(y, n, name):
    arr = np.asarray(y)
    if arr.ndim != 1 or len(arr) != n:
        raise ValueError(f"{name} must be a 1D array matching rows of X")
    if arr.dtype == bool:
        arr = arr.astype(int)
    try:
        arr = arr.astype(float)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be binary") from None
    if not np.all(np.isfinite(arr)) or not np.all((arr == 0) | (arr == 1)):
        raise ValueError(f"{name} must contain only 0 and 1")
    return arr.astype(int)


def _sigmoid(z):
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))


def _metrics(y, pred):
    tp = int(np.sum((y == 1) & (pred == 1)))
    fp = int(np.sum((y == 0) & (pred == 1)))
    tn = int(np.sum((y == 0) & (pred == 0)))
    fn = int(np.sum((y == 1) & (pred == 0)))
    precision = tp / (tp + fp) if tp + fp > 0 else None
    recall = tp / (tp + fn) if tp + fn > 0 else None
    if precision is None or recall is None:
        f1 = None
    elif precision + recall == 0:
        f1 = 0.0
    else:
        f1 = 2 * precision * recall / (precision + recall)
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float((tp + tn) / len(y)), "precision": precision, "recall": recall, "f1": f1}


def evaluate_pipeline(X_train, y_train, X_val, y_val, X_test, y_test, lr=0.5, steps=200, l2=0.0, fn_cost=5.0, fp_cost=1.0):
    Xtr_raw, Xva_raw, Xte_raw = _matrix(X_train, "X_train"), _matrix(X_val, "X_val"), _matrix(X_test, "X_test")
    if not (Xtr_raw.shape[1] == Xva_raw.shape[1] == Xte_raw.shape[1]):
        raise ValueError("all feature matrices must have the same number of columns")
    ytr = _labels(y_train, len(Xtr_raw), "y_train")
    yva = _labels(y_val, len(Xva_raw), "y_val")
    yte = _labels(y_test, len(Xte_raw), "y_test")
    if isinstance(lr, bool) or not np.isscalar(lr) or not np.isfinite(float(lr)) or float(lr) <= 0:
        raise ValueError("lr must be a finite positive number")
    if isinstance(steps, bool) or not isinstance(steps, (int, np.integer)) or int(steps) < 1:
        raise ValueError("steps must be a positive integer")
    if isinstance(l2, bool) or not np.isscalar(l2) or not np.isfinite(float(l2)) or float(l2) < 0:
        raise ValueError("l2 must be a finite non-negative number")
    for name, v in (("fn_cost", fn_cost), ("fp_cost", fp_cost)):
        if isinstance(v, bool) or not np.isscalar(v) or not np.isfinite(float(v)) or float(v) < 0:
            raise ValueError(f"{name} must be a finite non-negative number")
    lr, steps, l2, fn_cost, fp_cost = float(lr), int(steps), float(l2), float(fn_cost), float(fp_cost)

    # Fit the scaler on TRAINING ROWS ONLY.
    mean = Xtr_raw.mean(axis=0)
    raw_std = Xtr_raw.std(axis=0)
    scale = np.where(raw_std == 0, 1.0, raw_std)
    Xtr = (Xtr_raw - mean) / scale
    Xva = (Xva_raw - mean) / scale
    Xte = (Xte_raw - mean) / scale

    # Train logistic regression on the scaled training split only.
    n, d = Xtr.shape
    w = np.zeros(d, dtype=float)
    b = 0.0
    ytr_f = ytr.astype(float)
    for _ in range(steps):
        z = Xtr @ w + b
        p = _sigmoid(z)
        residual = p - ytr_f
        grad_w = (Xtr.T @ residual) / n + l2 * w
        grad_b = float(np.mean(residual))
        w = w - lr * grad_w
        b = b - lr * grad_b

    pva = _sigmoid(Xva @ w + b)
    pte = _sigmoid(Xte @ w + b)

    # Choose the threshold on VALIDATION data only (ties -> highest threshold).
    best_t, best_cost = None, None
    for t in np.unique(np.concatenate(([0.0, 1.0], pva))):
        pred = pva >= t
        fp = int(np.sum((yva == 0) & pred))
        fn = int(np.sum((yva == 1) & ~pred))
        cost = fp_cost * fp + fn_cost * fn
        if best_cost is None or cost <= best_cost:
            best_t, best_cost = float(t), float(cost)

    # Baseline: majority class learned from training labels, evaluated on validation.
    n_pos = int(ytr.sum())
    majority = 1 if n_pos > len(ytr) - n_pos else 0
    baseline_pred = np.full(len(yva), majority, dtype=int)
    val_pred = (pva >= best_t).astype(int)
    test_pred = (pte >= best_t).astype(int)
    return {
        "mean": mean, "scale": scale, "w": w, "b": float(b),
        "majority": int(majority), "threshold": best_t,
        "baseline_val": _metrics(yva, baseline_pred),
        "val": _metrics(yva, val_pred),
        "test": _metrics(yte, test_pred),
    }


rng = np.random.default_rng(7)
X = rng.normal(size=(40, 2)); y = (X[:, 0] + rng.normal(scale=0.5, size=40) > 0).astype(int)
print(evaluate_pipeline(X[:24], y[:24], X[24:32], y[24:32], X[32:], y[32:])["threshold"])
`,
      tests: String.raw`import random as _random
import numpy as np
from numpy.testing import assert_allclose

def _data(seed, n=60, d=2):
    rnd = _random.Random(seed)
    X = np.array([[rnd.gauss(-1.2, 0.8) + 0.8 * (i % 3 - 1), rnd.gauss(0.0, 1.0) + 0.5 * (i % 2)] for i in range(n)])
    logits = 0.8 * X[:, 0] - 0.4 * X[:, 1] + rnd.gauss(0, 0.2)
    y = (logits > np.median(logits) - 0.4).astype(int)
    return X, y

def _split(X, y):
    return X[:36], y[:36], X[36:48], y[36:48], X[48:], y[48:]

def _proba(X, w, b):
    z = X @ w + b
    e = np.exp(-np.abs(z))
    return np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))

def test_no_scaler_or_weight_leakage_from_test_or_validation():
    """Changing validation/test features or test labels must not change mean, scale, weights, threshold, baseline or validation metrics."""
    X, y = _data(SEED)
    Xtr, ytr, Xva, yva, Xte, yte = _split(X, y)
    base = evaluate_pipeline(Xtr, ytr, Xva, yva, Xte, yte, lr=0.4, steps=80)
    assert_allclose(base["mean"], Xtr.mean(axis=0), rtol=1e-12)
    assert_allclose(base["scale"], np.where(Xtr.std(axis=0) == 0, 1.0, Xtr.std(axis=0)), rtol=1e-12)
    # Change ONLY test features and labels: nothing fitted on train/validation may move.
    Xte2 = Xte - 3000.0
    yte2 = 1 - yte
    changed = evaluate_pipeline(Xtr, ytr, Xva, yva, Xte2, yte2, lr=0.4, steps=80)
    for key in ("mean", "scale", "w", "b", "threshold", "majority"):
        assert_allclose(changed[key], base[key], rtol=1e-12, atol=1e-12), f"{key} changed when only test data changed: leakage"
    assert changed["baseline_val"] == base["baseline_val"] and changed["val"] == base["val"]
    assert changed["test"] != base["test"]
    # Changing validation features/labels may move validation decisions, but must not change scaler or training.
    Xva2 = Xva + 5000.0
    va3 = evaluate_pipeline(Xtr, ytr, Xva2, 1 - yva, Xte, yte, lr=0.4, steps=80)
    for key in ("mean", "scale", "w", "b"):
        assert_allclose(va3[key], base[key], rtol=1e-12, atol=1e-12), f"{key} leaked from validation"

def test_threshold_is_validation_optimum_and_test_uses_frozen_threshold():
    """The returned threshold minimises validation cost and test metrics use that same frozen threshold."""
    X, y = _data(SEED + 1, n=80)
    Xtr, ytr, Xva, yva, Xte, yte = X[:48], y[:48], X[48:64], y[48:64], X[64:], y[64:]
    for fn_cost, fp_cost in [(5.0, 1.0), (1.0, 4.0), (2.0, 2.0)]:
        out = evaluate_pipeline(Xtr, ytr, Xva, yva, Xte, yte, lr=0.3, steps=60, fn_cost=fn_cost, fp_cost=fp_cost)
        pva = _proba((Xva - out["mean"]) / out["scale"], out["w"], out["b"])
        pte = _proba((Xte - out["mean"]) / out["scale"], out["w"], out["b"])
        costs = []
        for t in np.unique(np.concatenate(([0.0, 1.0], pva))):
            pred = pva >= t
            fp = int(np.sum((yva == 0) & pred)); fn = int(np.sum((yva == 1) & ~pred))
            costs.append((float(fn_cost * fn + fp_cost * fp), float(t)))
        min_cost = min(c for c, _ in costs)
        expected_t = max(t for c, t in costs if abs(c - min_cost) < 1e-12)
        assert abs(out["threshold"] - expected_t) < 1e-12, (out["threshold"], expected_t)
        # Independent metrics for validation and test at the frozen threshold.
        for split, probs, labels in (("val", pva, yva), ("test", pte, yte)):
            pred = (probs >= out["threshold"]).astype(int)
            tp = int(np.sum((labels == 1) & (pred == 1))); fp = int(np.sum((labels == 0) & (pred == 1)))
            tn = int(np.sum((labels == 0) & (pred == 0))); fn = int(np.sum((labels == 1) & (pred == 0)))
            precision = tp / (tp + fp) if tp + fp else None
            recall = tp / (tp + fn) if tp + fn else None
            f1 = None if precision is None or recall is None else (0.0 if precision + recall == 0 else 2 * precision * recall / (precision + recall))
            got = out[split]
            assert (got["tp"], got["fp"], got["tn"], got["fn"]) == (tp, fp, tn, fn)
            assert abs(got["accuracy"] - (tp + tn) / len(labels)) < 1e-12
            assert got["precision"] == precision and got["recall"] == recall and got["f1"] == f1

def test_baseline_majority_and_metrics_f1():
    """Baseline is the majority class from train (ties 0) and F1 is harmonic; undefined metrics are None."""
    y_train = [0, 0, 0, 1]
    X = np.array([[0.0], [1.0], [2.0], [3.0]])
    y_val = [0, 0, 1, 1]
    y_test = [0, 0, 0, 0]
    out = evaluate_pipeline(X, y_train, X + 0.1, y_val, X + 0.2, y_test, lr=0.2, steps=10)
    assert out["majority"] == 0 and out["baseline_val"]["tp"] == 0 and out["baseline_val"]["fn"] == 2
    assert out["baseline_val"]["precision"] is None and out["baseline_val"]["recall"] == 0.0 and out["baseline_val"]["f1"] is None
    assert out["baseline_val"]["accuracy"] == 0.5
    # Tied training labels -> majority 0
    tie = evaluate_pipeline(X, [1, 1, 0, 0], X, [1, 0, 0, 0], X, [0, 0, 0, 0], lr=0.2, steps=10)
    assert tie["majority"] == 0

def test_constant_feature_stability_and_invalid_inputs():
    """A constant training column stays finite; extreme values stay finite; invalid shapes/params/labels raise ValueError."""
    X = np.array([[5.0, i] for i in range(30)], dtype=float)
    y = np.array([i % 2 for i in range(30)])
    out = evaluate_pipeline(X[:18], y[:18], X[18:24], y[18:24], X[24:], y[24:], lr=0.2, steps=20)
    assert out["scale"][0] == 1.0 and out["mean"][0] == 5.0
    assert np.all(np.isfinite(out["w"])) and np.isfinite(out["b"])
    Xe = np.array([[1e6, -1e6], [-1e6, 1e6]] * 15, dtype=float)
    ye = np.array([0, 1] * 15)
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        e = evaluate_pipeline(Xe[:18], ye[:18], Xe[18:24], ye[18:24], Xe[24:], ye[24:], lr=0.1, steps=10)
    assert np.all(np.isfinite(e["w"])) and np.isfinite(e["b"])
    X0 = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0], [7.0, 8.0]])
    y0 = np.array([0, 1, 0, 1])
    for args, kwargs in [
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], X0[3:], y0[3:]), {"lr": 0.0}),
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], X0[3:], y0[3:]), {"steps": 0}),
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], X0[3:], y0[3:]), {"steps": 2.5}),
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], X0[3:], y0[3:]), {"l2": -1.0}),
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], X0[3:], y0[3:]), {"fn_cost": -1.0}),
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], X0[3:], y0[3:]), {"fp_cost": True}),
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], X0[3:], [0, 2]), {}),
        ((X0[:2], [0, 2], X0[2:3], y0[2:3], X0[3:], y0[3:]), {}),
        ((X0[:2], y0[:2], X0[2:3], y0[2:3], np.empty((0, 2)), np.array([])), {}),
        ((np.array([[1.0], [2.0]]), y0[:2], np.array([[3.0, 4.0]]), [0], X0[3:], y0[3:]), {}),
        (([1.0, 2.51], [0, 1], [0.1], [0], [0.2], [0]), {}),
    ]:
        try:
            evaluate_pipeline(*args, **kwargs)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid input {args!r}, {kwargs!r}")
`,
      wrong: [
        String.raw`import numpy as np


def evaluate_pipeline(X_train, y_train, X_val, y_val, X_test, y_test, lr=0.5, steps=200, l2=0.0, fn_cost=5.0, fp_cost=1.0):
    Xtr_raw = np.asarray(X_train, dtype=float); Xva_raw = np.asarray(X_val, dtype=float); Xte_raw = np.asarray(X_test, dtype=float)
    ytr = np.asarray(y_train, dtype=int); yva = np.asarray(y_val, dtype=int); yte = np.asarray(y_test, dtype=int)
    all_X = np.vstack([Xtr_raw, Xva_raw, Xte_raw])
    mean = all_X.mean(axis=0); std = all_X.std(axis=0)
    scale = np.where(std == 0, 1.0, std)
    Xtr = (Xtr_raw - mean) / scale; Xva = (Xva_raw - mean) / scale; Xte = (Xte_raw - mean) / scale
    n, d = Xtr.shape; w = np.zeros(d); b = 0.0
    for _ in range(int(steps)):
        z = Xtr @ w + b; e = np.exp(-np.abs(z)); p = np.where(z >= 0, 1 / (1 + e), e / (1 + e))
        w = w - float(lr) * ((Xtr.T @ (p - ytr)) / n + float(l2) * w)
        b = b - float(lr) * float(np.mean(p - ytr))
    def proba(X):
        z = X @ w + b; e = np.exp(-np.abs(z)); return np.where(z >= 0, 1 / (1 + e), e / (1 + e))
    pva, pte = proba(Xva), proba(Xte)
    def metrics(y, p):
        tp = int(np.sum((y == 1) & p)); fp = int(np.sum((y == 0) & p)); tn = int(np.sum((y == 0) & ~p)); fn = int(np.sum((y == 1) & ~p))
        pr = tp / (tp + fp) if tp + fp else None; rc = tp / (tp + fn) if tp + fn else None
        f1 = None if pr is None or rc is None else (0.0 if pr + rc == 0 else 2 * pr * rc / (pr + rc))
        return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float((tp + tn) / len(y)), "precision": pr, "recall": rc, "f1": f1}
    best_t, best_cost = 0.5, None
    for t in np.unique(np.concatenate(([0.0, 1.0], pva))):
        pred = pva >= t; fp = int(np.sum((yva == 0) & pred)); fn = int(np.sum((yva == 1) & ~pred))
        cost = float(fp_cost * fp + fn_cost * fn)
        if best_cost is None or cost <= best_cost: best_t, best_cost = float(t), cost
    majority = 1 if int(ytr.sum()) > len(ytr) - int(ytr.sum()) else 0
    return {"mean": mean, "scale": scale, "w": w, "b": float(b), "majority": majority, "threshold": best_t, "baseline_val": metrics(yva, np.full(len(yva), majority, dtype=int)), "val": metrics(yva, (pva >= best_t).astype(int)), "test": metrics(yte, (pte >= best_t).astype(int))}


rng = np.random.default_rng(7)
X = rng.normal(size=(40, 2)); y = (X[:, 0] + rng.normal(scale=0.5, size=40) > 0).astype(int)
print(evaluate_pipeline(X[:24], y[:24], X[24:32], y[24:32], X[32:], y[32:])["threshold"])
`,
        String.raw`import numpy as np


def evaluate_pipeline(X_train, y_train, X_val, y_val, X_test, y_test, lr=0.5, steps=200, l2=0.0, fn_cost=5.0, fp_cost=1.0):
    Xtr_raw = np.asarray(X_train, dtype=float); Xva_raw = np.asarray(X_val, dtype=float); Xte_raw = np.asarray(X_test, dtype=float)
    ytr = np.asarray(y_train, dtype=int); yva = np.asarray(y_val, dtype=int); yte = np.asarray(y_test, dtype=int)
    mean = Xtr_raw.mean(axis=0); raw_std = Xtr_raw.std(axis=0); scale = np.where(raw_std == 0, 1.0, raw_std)
    Xtr = (Xtr_raw - mean) / scale; Xva = (Xva_raw - mean) / scale; Xte = (Xte_raw - mean) / scale
    n, d = Xtr.shape; w = np.zeros(d); b = 0.0
    for _ in range(int(steps)):
        z = Xtr @ w + b; e = np.exp(-np.abs(z)); p = np.where(z >= 0, 1 / (1 + e), e / (1 + e))
        w = w - float(lr) * ((Xtr.T @ (p - ytr)) / n + float(l2) * w); b = b - float(lr) * float(np.mean(p - ytr))
    def proba(X):
        z = X @ w + b; e = np.exp(-np.abs(z)); return np.where(z >= 0, 1 / (1 + e), e / (1 + e))
    pva, pte = proba(Xva), proba(Xte)
    def metrics(y, p):
        tp = int(np.sum((y == 1) & p)); fp = int(np.sum((y == 0) & p)); tn = int(np.sum((y == 0) & ~p)); fn = int(np.sum((y == 1) & ~p))
        pr = tp / (tp + fp) if tp + fp else None; rc = tp / (tp + fn) if tp + fn else None
        f1 = None if pr is None or rc is None else (0.0 if pr + rc == 0 else 2 * pr * rc / (pr + rc))
        return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "accuracy": float((tp + tn) / len(y)), "precision": pr, "recall": rc, "f1": f1}
    # BUG: threshold selected on TEST labels/probabilities instead of validation.
    best_t, best_cost = 0.5, None
    for t in np.unique(np.concatenate(([0.0, 1.0], pte))):
        pred = pte >= t; fp = int(np.sum((yte == 0) & pred)); fn = int(np.sum((yte == 1) & ~pred))
        cost = float(fp_cost * fp + fn_cost * fn)
        if best_cost is None or cost <= best_cost: best_t, best_cost = float(t), cost
    majority = 1 if int(ytr.sum()) > len(ytr) - int(ytr.sum()) else 0
    return {"mean": mean, "scale": scale, "w": w, "b": float(b), "majority": majority, "threshold": best_t, "baseline_val": metrics(yva, np.full(len(yva), majority, dtype=int)), "val": metrics(yva, (pva >= best_t).astype(int)), "test": metrics(yte, (pte >= best_t).astype(int))}


rng = np.random.default_rng(7)
X = rng.normal(size=(40, 2)); y = (X[:, 0] + rng.normal(scale=0.5, size=40) > 0).astype(int)
print(evaluate_pipeline(X[:24], y[:24], X[24:32], y[24:32], X[32:], y[32:])["threshold"])
`,
      ],
      hints: [
        "The scaler must use X_train only: mean = X_train.mean(axis=0), std on X_train, zero-variance column scale 1. Scale validation and test afterwards with those same training values.",
        "The threshold loop must use y_val and p_val only: candidates from [0,1] + validation probabilities, cost = fn_cost*fn + fp_cost*fp, cost <= best_cost to keep the highest threshold on a tie. Test labels are only passed to the final metric call.",
        "Return all nine keys. Baseline metrics evaluate constant majority predictions on validation; validation and test metric dicts use predictions proba >= threshold. Return None for undefined precision/recall/F1, harmonic F1.",
      ],
      docs: [
        ["Leakage checklist", "Fit scalers/imputers on train only; choose hyperparameters, early stopping and thresholds on validation only; touch test once after decisions are frozen."],
        ["AI-written code audit", "Read the order of operations, not just the metric names: searching for test labels in training/scaling/threshold loops is the fastest way to catch optimistic results."],
        ["Fixed threshold", "The selected validation threshold is stored as a number and reused on test; test labels never move it."],
      ],
      takeaway: "Repair the order of operations first: train fits, validation chooses, test reports once.",
      skill: "python.reviewing-generated-code.debug",
      objectives: {
        test_threshold_is_validation_optimum_and_test_uses_frozen_threshold: "python.honest-model-evaluation.interpret",
        test_baseline_majority_and_metrics_f1: "python.honest-model-evaluation.write",
      },
    },
    {
      id: "py7.read-model",
      version: 1,
      kind: "questions",
      title: "Read arrays, probabilities and evaluation results critically",
      mobile: [],
      concepts: ["numpy-arrays", "logistic-regression-from-scratch", "honest-model-evaluation"],
      goal: "Interpret shapes and broadcasting, stable sigmoid probabilities, coefficients, thresholds, class imbalance and train/validation gaps without overclaiming.",
      instructions: ["Answer from what you built in this module."],
      questions: [
        { id: "q_axis", prompt: "X is a NumPy array with shape (100, 4) holding 100 customers and 4 features. What is the shape of np.mean(X, axis=0)?", options: ["(100,)", "(4,)", "() — a scalar", "(100, 4)"], answer: 1, explain: "axis=0 reduces over rows; one mean is produced for each of the 4 columns, so the result has shape (4,).", skill: "python.numpy-arrays.interpret" },
        { id: "q_broadcast", prompt: "mean has shape (4,) and X has shape (100, 4). What does X - mean do?", options: ["Raises a ValueError because shapes differ", "Subtracts mean[j] from column j on every row, returning shape (100, 4)", "Subtracts mean from the first 4 rows only", "Reshapes X to (100, 4, 4)"], answer: 1, explain: "Broadcasting aligns shapes from the right: (4,) is stretched across the 100 rows, so each column is centred.", skill: "python.numpy-arrays.interpret" },
        { id: "q_sigmoid", prompt: "What goes wrong with 1 / (1 + np.exp(-z)) when z = -1000?", options: ["Nothing: it is always numerically safe", "np.exp(1000) overflows to inf with a RuntimeWarning; use exp(-|z|) and the stable branch for negative z", "The result becomes negative", "Sigmoid cannot take negative numbers"], answer: 1, explain: "exp(1000) is inf in float64. Computing e = exp(-|z|) keeps the exponent non-positive and avoids overflow.", skill: "python.logistic-regression-from-scratch.interpret" },
        { id: "q_coef", prompt: "A logistic regression fitted to a synthetic churn dataset has a positive coefficient for support_tickets. Which statement is supported?", options: ["Each extra support ticket causes a fixed 42 percentage-point rise in churn", "Holding the other features fixed, higher support tickets are associated with higher log-odds of churn; this is not proof of causation, and the probability change depends on the customer's current probability", "Support tickets are the only cause of churn", "All customers with support tickets will churn"], answer: 1, explain: "A logistic coefficient describes conditional association on the log-odds scale. It is not a causal effect, not a constant probability change, and depends on the model and data.", skill: "python.logistic-regression-from-scratch.interpret" },
        { id: "q_threshold", prompt: "The threshold was chosen on validation data using business costs, then applied once to test data. A colleague wants to adjust the threshold to improve the test score. What is the right response?", options: ["Tune the threshold on test until the score is higher", "Keep the threshold frozen from validation and report test once as the final estimate; tuning on test would leak it into model selection", "Set the threshold to 0.5 regardless of costs", "Delete the test set and use training accuracy"], answer: 1, explain: "Test data estimates generalisation only if decisions (scaler, model, threshold) are frozen before touching it. Validation data is for choosing.", skill: "python.honest-model-evaluation.interpret" },
        { id: "q_imbalance", prompt: "Only 8% of customers churn. A model predicts 'no churn' for everyone and reports 92% accuracy. What should the report say?", options: ["The model is excellent: 92% is high", "Accuracy alone hides the failure: report the majority baseline, confusion matrix, recall, precision, F1 and business cost; this model finds zero churners", "Report only the F1 score without the confusion matrix", "Remove churners from the test set"], answer: 1, explain: "With a 8% positive rate, the majority baseline already has 92% accuracy and recall 0. Compare against that baseline with metrics that expose missed churners.", skill: "python.honest-model-evaluation.interpret" },
        { id: "q_overfit", prompt: "Training F1 is 0.99, validation F1 is 0.55, and the gap grew across epochs while training loss kept falling. What is the most defensible reading?", options: ["The model is ready; test F1 will be close to 0.99", "The model is probably overfitting (or leaking training information): inspect the gap, choose model/epochs on validation, and report test once after freezing decisions", "Report the training F1 because it is higher", "Delete the validation set to close the gap"], answer: 1, explain: "A large train-validation gap that worsens while training loss falls signals overfitting or leakage. Validation guides decisions; test reports once.", skill: "python.honest-model-evaluation.interpret" },
      ],
      hints: ["Which axis is reduced?", "What is exp(1000)?", "What data chose the threshold?"],
      docs: [
        ["Reading a model", "Shapes and axes define whether a computation touches rows or columns; probabilities are not class decisions; coefficients are associations, not causal effects."],
        ["Honest evaluation", "Compare with the majority baseline, report confusion metrics and costs, choose thresholds/models on validation, and treat test as a one-time estimate."],
      ],
      takeaway: "A model report is trustworthy when shapes, thresholds and claims are read as carefully as the code.",
    },
    {
      id: "py7.ai-audit",
      version: 1,
      kind: "questions",
      title: "Audit an AI-written churn evaluation script",
      mobile: ["py-audit-1"],
      concepts: ["reviewing-generated-code", "numpy-arrays", "logistic-regression-from-scratch", "honest-model-evaluation"],
      goal: "Read an AI-written training/evaluation snippet and spot leakage, shape misuse, accuracy-only reporting, premature 'model ready' claims and causal overreach — then choose the correct repair order.",
      instructions: ["Read the AI-written script below, then choose the most accurate audit finding for each question."],
      code: String.raw`# AI-generated churn evaluation (claimed ready)
import numpy as np

# X_train, X_val, X_test have 6 features; y arrays are 0/1 churn labels
X_all = np.vstack([X_train, X_val, X_test])
mean = X_all.mean(axis=0)
std = X_all.std(axis=0)
X_train_s = (X_train - mean) / std

model = train_logistic(X_train_s, y_train, steps=200)
p_test = predict_proba(X_test, model["w"], model["b"])

best_t, best_acc = 0.5, 0.0
for t in [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]:
    acc = np.mean((p_test >= t).astype(int) == y_test)
    if acc > best_acc:
        best_t, best_acc = t, acc

print(f"Churn model ready: {best_acc:.0%} accuracy at threshold {best_t}")
print("Each extra support ticket causes churn to rise by the coefficient.")`,
      questions: [
        { id: "q_scale_line", prompt: "Which operation in the script leaks validation/test information into training preprocessing?", options: ["Calling predict_proba on X_test", "Stacking X_train, X_val and X_test into X_all to compute mean and std, then using those statistics in X_train_s", "Sorting the threshold list", "Printing best_acc"], answer: 1, explain: "The scaler statistics must be fitted on training rows only. Stacking all splits means test/validation feature distributions influence how the training features are scaled.", skill: "python.reviewing-generated-code.read" },
        { id: "q_axis_shape", prompt: "If X_all has shape (1000, 6), what is the shape of X_all.std(axis=0) and how does (X_train - mean) / std behave?", options: ["Shape (1000,); it divides each row by its own standard deviation", "Shape (6,); it broadcasts across rows and scales each feature column by its own mean and std", "Shape (1,); broadcasting fails unless keepdims=True is used", "Shape (1000, 6); it computes one std per cell"], answer: 1, explain: "Reducing axis=0 gives one value per column, shape (6,), which broadcasts over the 1000 rows. That is mathematically right; the bug is which rows were used to compute those 6 statistics.", skill: "python.numpy-arrays.interpret" },
        { id: "q_threshold_bug", prompt: "The script loops over thresholds on p_test and y_test to choose best_t. Why is that a problem?", options: ["No problem: test data is the right place to tune thresholds", "It selects the decision rule using test labels, making the reported test performance optimistic; the threshold must be chosen on validation data with explicit costs and frozen before test", "The threshold list is too short; test the same loop from 0.01 to 0.99", "Thresholds must always be exactly 0.5"], answer: 1, explain: "Choosing a threshold on test fits the test set. Use validation data and business costs for the threshold, freeze it, and apply it once to test.", skill: "python.honest-model-evaluation.interpret" },
        { id: "q_accuracy_bug", prompt: "If about 8% of customers churn, what is wrong with printing only best_acc as proof that the model is ready?", options: ["Nothing: 80% accuracy is always strong", "Accuracy hides imbalance: an all-no-churn baseline already gets about 92%; the report needs the baseline, confusion matrix, recall, precision, F1 and cost impact", "Accuracy should be computed only on churners", "The threshold loop already proves there is no imbalance"], answer: 1, explain: "With a 8% positive rate, always predicting 0 gives ~92% accuracy and catches no churners. Baseline and confusion metrics are needed, not accuracy alone.", skill: "python.honest-model-evaluation.interpret" },
        { id: "q_hardcoded", prompt: "The script prints 'Churn model ready' after one training call with no baseline, no validation evaluation, no test confusion matrix and no loss/gradient check. What can be concluded from its output?", options: ["The model is ready because it printed accuracy", "Only that some number was computed: readiness requires comparison with the majority baseline, validation-selected decisions, a test confusion matrix and honest limitations; the claim is unsupported", "The model is causal because it uses logistic regression", "The test set is not needed once training finishes"], answer: 1, explain: "A print statement is not evidence. Check baseline comparison, unfrozen test, metrics beyond accuracy and whether gradients/training behave as expected before calling a model ready.", skill: "python.logistic-regression-from-scratch.interpret" },
        { id: "q_causal", prompt: "The last line claims each extra support ticket causes churn to rise by the coefficient. What is the audit finding?", options: ["Correct if the model uses logistic regression", "Overclaim: a coefficient describes conditional association on the log-odds scale for this synthetic dataset; scaling changes units, correlated/omitted variables can confound, and causation needs a design, not a fit", "Correct if accuracy is above 80%", "The coefficient proves causation only after enough gradient descent steps"], answer: 1, explain: "Predictive models describe associations under their assumptions. Causal claims need a credible design (randomisation, natural experiment, etc.), not merely a coefficient or accuracy.", skill: "python.logistic-regression-from-scratch.interpret" },
        { id: "q_fix", prompt: "Which repair order is correct for the script?", options: ["Fit the scaler on all rows, pick the threshold on test, then evaluate validation", "Split train/validation/test; fit mean/std on train only; train on scaled train; choose threshold on validation with business costs; freeze it and evaluate test once with confusion metrics and baseline comparison", "Train on test, choose the threshold on validation, then report training accuracy", "Drop validation and tune both the model and threshold on test"], answer: 1, explain: "The order matters: training statistics from train only, decisions (model/epochs/threshold) from validation, and one frozen evaluation on test including baseline and confusion metrics.", skill: "python.reviewing-generated-code.debug" },
      ],
      hints: ["Which rows computed mean and std?", "Which labels chose the threshold?", "What claim does a coefficient support?"],
      docs: [
        ["AI code review checklist", "Check data flow first: what rows feed scaler statistics, training, threshold selection and the reported score? Then check metric honesty, baseline comparison and claims."],
        ["Synthetic data caveat", "Even on a synthetic dataset, a fitted model shows patterns in the generator, not real-world causal effects. State limits and never present coefficients as business causes."],
      ],
      takeaway: "When auditing AI-written ML code, follow the data and the decisions: leakage and overclaims hide in the order of lines.",
    },
  ],
};
