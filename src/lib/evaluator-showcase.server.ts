import type { EvaluatorShowcaseContent } from "./evaluator-showcase";

const SHOWCASE: EvaluatorShowcaseContent = {
  title: "Our produce freshness model",
  intro: "We built and trained this computer-vision model as part of our FreshTrack CBSE Class 12 capstone project. It looks at a produce photo and predicts both the item and whether it appears healthy or rotten. Try it below, then explore our training and evaluation results.",
  stats: [
    { icon: "produce", value: "14", label: "produce types", expandedLabel: "produce types - tap to hide", collapsedLabel: "produce types - tap to see" },
    { icon: "classes", value: "28", label: "item + condition classes" },
    { icon: "input", value: "160 × 160", label: "RGB image input" },
    { icon: "prediction", value: "In browser", label: "model prediction" },
  ],
  produceTypes: ["Apple", "Banana", "Bell pepper", "Carrot", "Cucumber", "Grape", "Guava", "Ber", "Mango", "Orange", "Pomegranate", "Potato", "Strawberry", "Tomato"],
  labelAliases: { Jujube: "Ber", Bellpepper: "Bell pepper" },
  tryModel: {
    eyebrow: "LIVE DEMO",
    title: "Try our model",
    description: "Capture a photo or choose one from your device. The model compares it with its 28 learned labels.",
    busyLabel: "Running our trained model…",
    hint: "Frame one fruit or vegetable clearly, then capture.",
    captureLabel: "Capture item",
  },
  prediction: {
    label: "Model prediction",
    healthy: "healthy",
    rotten: "rotten",
    disclaimer: "This score is the model's confidence for its top label, not a guarantee of food safety. You can review and edit the item before saving it.",
  },
  dataset: {
    eyebrow: "THE DATASET",
    title: "What the model knows",
    description: "Every produce was trained in two conditions, healthy and rotten. Tap a produce to see its classes.",
    notesTitle: "Dataset notes",
    notes: [
      "Bell pepper was trained on green capsicum (Shimla mirch). Red or yellow peppers share the same shape, so the model may be less confident on them.",
      "Mango and orange overlap: similar colour and cut texture means the model sometimes mixes the two when the photo is close up.",
      "Ber is labelled Jujube in the dataset files and in the training charts below; the app always displays it as Ber, the name used across India.",
    ],
  },
  pipeline: {
    eyebrow: "HOW IT WORKS",
    title: "From photo to prediction",
    description: "A compact image-classification pipeline designed to run inside the FreshTrack web app.",
    steps: [
      { title: "Prepare the photo", text: "The captured image is resized to 160 × 160 pixels and represented as three RGB color channels." },
      { title: "Normalize pixels", text: "Pixel values are scaled from 0 to 255 to approximately -1 to +1, matching the model's expected input." },
      { title: "Choose a class", text: "The model scores 28 labels: 14 produce types, each with Healthy and Rotten conditions. The highest score is shown." },
    ],
    note: "TensorFlow.js loads the trained model in the browser and performs the prediction there. If you choose to add the result to your pantry, FreshTrack continues through its normal item-saving flow; saving the photo may upload it with that pantry item.",
  },
  training: {
    eyebrow: "TRAINING RESULTS",
    title: "How learning progressed",
    description: "These curves plot training and validation accuracy and loss over 13 epochs. The dashed marker identifies where fine-tuning begins.",
    chart: {
      assetPath: "accuracy_curve.png",
      alt: "Training chart showing accuracy and loss across epochs 0 to 12, with a dashed line marking the start of fine-tuning at epoch 7.",
      caption: "Accuracy and loss during training",
      linkLabel: "Open accuracy and loss chart",
    },
    explanations: [
      { title: "Accuracy: how often the class was right", text: "Accuracy is the share of examples assigned the correct label. The validation line rises to roughly 95% and stays near that level, while training accuracy improves overall. A validation score is useful as a check on examples not used for the training updates, but it does not promise the same result for every real-world photo." },
      { title: "Loss: how wrong the predictions were", text: "Loss penalizes incorrect predictions, with larger penalties for more confident mistakes. Lower is generally better. The validation loss trends down across the run. Around epoch 8, the training curves visibly jump after fine-tuning begins, then recover; that instability is worth noting rather than hiding." },
    ],
    note: "Read the validation curves alongside accuracy: a good-looking training score alone can hide weak generalization. These plots describe this training run, not a food-safety test or a guarantee of performance in every lighting, angle, variety, or stage of spoilage.",
  },
  confusion: {
    eyebrow: "CLASS-BY-CLASS CHECK",
    title: "Where the model gets confused",
    description: "The confusion matrix breaks results out across all 28 item-and-condition labels.",
    chart: {
      assetPath: "confusion_matrix.png",
      alt: "A 28 by 28 confusion matrix for fourteen produce types, each split into Healthy and Rotten classes. Most counts appear along the main diagonal, with some off-diagonal errors.",
      caption: "Confusion matrix, 28 produce-condition classes",
      linkLabel: "Open full-size confusion matrix",
    },
    explanations: [
      { title: "How to read it", text: "Each row is the actual label and each column is the model's predicted label. Counts on the main diagonal are correct classifications. Counts away from the diagonal show which labels were mixed up, for example, a healthy item predicted as rotten." },
      { title: "What to look for", text: "The matrix is strongly concentrated along its diagonal, while the remaining cells reveal specific mistakes to investigate. Row totals differ, so raw counts should not be compared as if every class had the same number of examples; a normalized matrix would make per-class rates easier to compare." },
    ],
    note: "This chart does not identify the cause of a mistake. Similar colors, bruising, lighting, background, and class imbalance are possible factors to investigate with more examples, not conclusions proved by this matrix alone. In the charts, the ber fruit appears under its dataset label Jujube; FreshTrack displays that class as Ber.",
  },
  footer: {
    title: "A CBSE Class 12 team project",
    text: "We developed this custom-trained image classifier as a team for our FreshTrack CBSE Class 12 capstone project. It is an educational prototype, not a substitute for checking produce yourself or following food safety guidance.",
    documentAsset: "FreshTrack_Technical_Explainer.pdf",
    documentLabel: "Read the full technical explainer (PDF)",
  },
};

export function getEvaluatorShowcaseContent() {
  return SHOWCASE;
}