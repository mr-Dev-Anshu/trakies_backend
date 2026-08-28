import mongoose from "mongoose";
import CheckPoint from "../models/checkPoints.js";
import CheckedPoint from "../models/checkedPoints.js";

export const addCheckedPoint = async (req, res) => {
  try {
    const { email, checkPointId } = req.body;

    if (!email || !checkPointId) {
      return res.status(404).json("Bad payload");
    }

    const isAllreadyCreated = await CheckedPoint.findOne({
      email,
      checkPointId,
    });

    if (isAllreadyCreated) {
      return res.status(400).json({ messaage: "Aready created" });
    }

    const newCheckedPoint = new CheckedPoint(req.body);
    await newCheckedPoint.save();

    return res.status(200).json(newCheckedPoint);
  } catch (error) {
    return res.status(500).json(error.message);
  }
};

export const getCheckedPoints = async (req, res) => {
  try {
    const email = req.query.email;
    const tourId = req.query.tourId;

    if (!email || !tourId) {
      return res
        .status(400)
        .json("Please provide the email and tour ID");
    }

    console.log(email);

    const checkedPoints = await CheckedPoint.find({
      email,
      tourId,
    });

    const checkedPointsId = checkedPoints.map((ch) =>
      ch.checkPointId.toString()
    );

    console.log(checkedPointsId);

    const checkPoint = await CheckPoint.find({ tourId });

    const result = checkPoint.map((check) => {
      return {
        ...check._doc,
        checked: checkedPointsId.includes(check._id.toString()),
      };
    });

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json(error.message);
  }
};

export const getAllCheckedUserByCheckPointId = async (req, res) => {
  try {
    const id = req.query.id;

    console.log(id);

    if (!id) {
      return res.status(400).json("Please Provide the checkpoint ID ");
    }

    const data = await CheckedPoint.aggregate([
      {
        $match: {
          checkPointId: new mongoose.Types.ObjectId(id),
        },
      },
      {
        $lookup: {
          from: "user_profiles",
          localField: "email",
          foreignField: "email",
          as: "profileData",
        },
      },
      {
        $unwind: "$profileData",
      },
    ]);

    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json(error.message);
  }
};

export const deleteCheckedPoint = async (req, res) => {
  try {
    const docId = req.query.id;

    if (!docId) {
      return res.status(400).json("Please provide the document ID");
    }

    const deletedCheckedPoint = await CheckedPoint.findByIdAndDelete(docId);

    if (!deletedCheckedPoint) {
      return res.status(404).json("CheckedPoint not found");
    }

    return res
      .status(200)
      .json({ message: "CheckedPoint deleted successfully" });
  } catch (error) {
    return res.status(500).json(error.message);
  }
};

export const resetCheckedPoints = async (req, res) => {
  try {
    const checkPointId = req.query.id;

    if (!checkPointId) {
      return res.status(400).json("Please provide the checkpoint ID");
    }

    const deleted = await CheckedPoint.deleteMany({ checkPointId });

    if (deleted.deletedCount === 0) {
      return res.status(404).json("CheckedPoint not found");
    }

    return res
      .status(200)
      .json({ message: "CheckedPoints deleted successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export const getAllCheckPointAndCheckedUser = async (req, res) => {
  try {
    const tourId = req.query.tourId;

    if (!tourId) {
      return res
        .status(400)
        .json({ message: "Tour id is required.." });
    }

    const checkPointData = await CheckPoint.aggregate([
      {
        $match: {
          tourId: new mongoose.Types.ObjectId(tourId),
        },
      },
      {
        $lookup: {
          from: "checkedpoints",
          localField: "_id",
          foreignField: "checkPointId",
          as: "checkedUsers",
        },
      },
      {
        $lookup: {
          from: "user_profiles",
          localField: "checkedUsers.email",
          foreignField: "email",
          as: "UserDetails",
        },
      },
      {
        $project: {
          checkedUsers: 0,
        },
      },
    ]);

    console.log(checkPointData);

    return res.status(200).json(checkPointData);
  } catch (error) {
    return res.status(500).json({
      error:
        error.message ||
        "Something went wrong while getting getAllCheckPointAndCheckedUser",
    });
  }
};