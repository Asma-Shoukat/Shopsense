"""Run the complete AI pipeline: gather -> clean -> features -> model -> evaluate.
Usage (from the backend folder):   python -m pipeline.run_all
"""
import config
from pipeline import clean, evaluate, features, gather, model


def run_pipeline(raw_csv=None, processed_dir=None, model_dir=None, verbose=True) -> dict:
    processed_dir = processed_dir or config.PROCESSED_DIR
    model_dir = model_dir or config.MODEL_DIR
    df, _ = gather.run(raw_csv, verbose=verbose)
    cleaned, _ = clean.run(df, processed_dir, verbose=verbose)
    train_df, test_df, prep = features.run(cleaned, processed_dir, model_dir, verbose=verbose)
    model.run(train_df, test_df, prep, processed_dir, model_dir, verbose=verbose)
    return evaluate.run(processed_dir, model_dir, verbose=verbose)


if __name__ == "__main__":
    run_pipeline()
    print("\nPipeline finished. You can now start the API:  uvicorn main:app --reload")
